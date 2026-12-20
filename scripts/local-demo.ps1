param([ValidateSet('start','stop','prepare','restart','services')][string]$Action='start')
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$runtime=Join-Path $env:TEMP 'AlmostHack-Local-v1'
$data=Join-Path $runtime 'pgdata'
$bin=Join-Path $root '../AlmostHack-Preview/qa/node_modules/@embedded-postgres/windows-x64/native/bin'
$node=(Get-Command node.exe).Source
if(!(Test-Path "$bin/pg_ctl.exe")){throw 'The local PostgreSQL runtime is missing. Install @embedded-postgres/windows-x64 in ../AlmostHack-Preview/qa.'}
if(!(Test-Path $runtime)){New-Item -ItemType Directory -Path $runtime | Out-Null}
function Get-DemoProcess([string]$service){
  $record=Join-Path $runtime "$service.json"
  if(Test-Path $record){
    $saved=Get-Content $record -Raw | ConvertFrom-Json
    $process=Get-Process -Id $saved.id -ErrorAction SilentlyContinue
    if($process -and $process.ProcessName -eq 'node' -and $process.StartTime.ToFileTimeUtc().ToString() -eq $saved.start){return $process}
  }
}
function Start-DemoNode([string]$service,[string]$cwd,[string[]]$arguments){
  if(Get-DemoProcess $service){Write-Output "$service already running";return}
  $process=Start-Process -FilePath $node -WorkingDirectory $cwd -ArgumentList $arguments -PassThru -WindowStyle Hidden -RedirectStandardOutput "$runtime/$service.log" -RedirectStandardError "$runtime/$service.err"
  @{id=$process.Id;start=$process.StartTime.ToFileTimeUtc().ToString()} | ConvertTo-Json | Set-Content "$runtime/$service.json"
  Write-Output "Started $service (PID $($process.Id))"
}
& "$bin/pg_ctl.exe" -D $data status *> $null
$running=($LASTEXITCODE -eq 0)
$redisDir=Join-Path $runtime 'redis-data'
$server=Get-ChildItem "$runtime/redis-8.12.2" -Filter redis-server.exe -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
function Invoke-LocalRedis([string]$command){
  $env:REDISCLI_AUTH=(Get-Content "$runtime/redis.pw" -Raw).Trim()
  try { & "$($server.DirectoryName)/redis-cli.exe" -h 127.0.0.1 -p 56379 $command 2>$null }
  finally { $env:REDISCLI_AUTH=$null }
}
if($Action -in @('stop','restart')){
  foreach($service in @('web','api','worker')){
    $process=Get-DemoProcess $service
    if($process){Stop-Process -InputObject $process}
  }
}
if($Action -eq 'stop'){
  if($server -and (Test-Path "$runtime/redis.pw") -and (Invoke-LocalRedis 'ping') -eq 'PONG'){Invoke-LocalRedis 'shutdown'}
  if($running){& "$bin/pg_ctl.exe" -D $data -m fast -w stop}
  return
}
if(!(Test-Path "$runtime/db.pw")){
  if(Test-Path "$data/PG_VERSION"){throw 'Missing local credentials. Keeping the existing database untouched.'}
  [guid]::NewGuid().ToString('N') | Set-Content -Encoding ascii "$runtime/db.pw"
  [guid]::NewGuid().ToString('N') | Set-Content -Encoding ascii "$runtime/fixture.key"
}
if(!(Test-Path "$data/PG_VERSION")){
  & "$bin/initdb.exe" -D $data -U localdemo --pwfile="$runtime/db.pw" -A scram-sha-256 --encoding=UTF8 --locale=C > "$runtime/init.log"
  if($LASTEXITCODE){throw 'Database initialization failed.'}
}
if(!$running){
  & "$bin/pg_ctl.exe" -D $data -l "$runtime/postgres.log" -o '-h 127.0.0.1 -p 55742' -w start
  if($LASTEXITCODE){throw 'Database failed to start.'}
}
$env:ALMOSTHACK_LOCAL_DEMO='1'
$env:NODE_ENV='development'
if($Action -ne 'prepare'){
  if(!$server){throw "Redis portable is missing in $runtime/redis-8.12.2"}
  if(!(Test-Path $redisDir)){New-Item -ItemType Directory -Path $redisDir | Out-Null}
  if(!(Test-Path "$runtime/redis.pw")){[guid]::NewGuid().ToString('N') | Set-Content -Encoding ascii "$runtime/redis.pw"}
  $secret=(Get-Content "$runtime/redis.pw" -Raw).Trim()
  if((Invoke-LocalRedis 'ping') -ne 'PONG'){
    @('bind 127.0.0.1','port 56379','protected-mode yes','maxmemory-policy noeviction','appendonly yes',"requirepass $secret") | Set-Content -Encoding ascii "$redisDir/redis.conf"
    $redis=Start-Process -FilePath $server.FullName -WorkingDirectory $redisDir -ArgumentList 'redis.conf' -PassThru -WindowStyle Hidden -RedirectStandardOutput "$runtime/redis.log" -RedirectStandardError "$runtime/redis.err"
    for($i=0;$i -lt 30;$i++){
      Start-Sleep -Milliseconds 250
      if($redis.HasExited){throw 'Redis failed to start. See redis.err.'}
      if((Invoke-LocalRedis 'ping') -eq 'PONG'){break}
    }
    if($i -eq 30){throw 'Redis did not respond.'}
  }
  Write-Output 'Redis ready on 127.0.0.1:56379'
  $env:REDIS_URL="redis://:${secret}@127.0.0.1:56379"
  $env:ALMOSTHACK_GH_OWNER=$null
  $env:ALMOSTHACK_GH_ID=$null
  if(Get-Command gh.exe -ErrorAction SilentlyContinue){
    $identity=gh.exe api --hostname github.com user --jq '{login,id}' | ConvertFrom-Json
    if($identity.login -eq 'almostalok' -and $identity.id -eq 172183098){
      $env:ALMOSTHACK_GH_OWNER=$identity.login
      $env:ALMOSTHACK_GH_ID=[string]$identity.id
      Write-Output "GitHub CLI connected as $($identity.login)"
    }
  }
  Start-DemoNode 'worker' "$root/apps/worker" @('dist/main.js')
  if($Action -eq 'services'){return}
}
$env:DATABASE_URL="postgresql://localdemo:$((Get-Content "$runtime/db.pw" -Raw).Trim())@127.0.0.1:55742/postgres?schema=public&connection_limit=8"
$env:ENCRYPTION_KEY=(Get-Content "$runtime/fixture.key" -Raw).Trim()
$env:SESSION_SECRET=[guid]::NewGuid().ToString('N')
$env:NODE_ENV='development'
$env:PORT='4000'
$env:APP_URL='http://localhost:3000'
$env:CORS_ORIGIN=$env:APP_URL
Push-Location "$root/apps/api"
try{
  & $node node_modules/prisma/build/index.js migrate deploy > "$runtime/migrations.log"
  if($LASTEXITCODE){throw 'Local migration failed.'}
  if($Action -eq 'prepare'){return}
  & $node ../../scripts/seed-local.cjs
  if($LASTEXITCODE){throw 'Seed failed.'}
  if($env:ALMOSTHACK_GH_OWNER){
    & $node ../../scripts/seed-github.cjs
    if($LASTEXITCODE){throw 'GitHub seed failed.'}
  }
  Start-DemoNode 'api' "$root/apps/api" @('dist/main.js')
  $env:NODE_ENV='production'
  $env:DATABASE_URL=$null
  $env:ENCRYPTION_KEY=$null
  $env:SESSION_SECRET=$null
  $env:REDIS_URL=$null
  $env:GITHUB_CLIENT_SECRET=$null
  Start-DemoNode 'web' "$root/apps/web" @('node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3000')
  Write-Output 'Local app at http://localhost:3000/local-demo'
}finally{Pop-Location}
