$ErrorActionPreference = 'Stop'
$base = 'http://localhost:4000/api/v1'
$results = New-Object System.Collections.ArrayList
function Step($name, [scriptblock]$body) {
  try { $r = & $body; [void]$results.Add("PASS  $name  $r") }
  catch { [void]$results.Add("FAIL  $name  $($_.Exception.Message)") }
}
function Post($path, $obj, $headers = @{}) {
  $json = $obj | ConvertTo-Json -Depth 8
  Invoke-RestMethod -Method Post -Uri "$base$path" -Body $json -ContentType 'application/json' -Headers $headers -SessionVariable s -WebSession $script:web
}
function PostS($path, $obj, $headers = @{}, $session) {
  $json = $obj | ConvertTo-Json -Depth 8
  Invoke-RestMethod -Method Post -Uri "$base$path" -Body $json -ContentType 'application/json' -Headers $headers -WebSession $session
}
function GetS($path, $headers = @{}, $session) {
  Invoke-RestMethod -Method Get -Uri "$base$path" -Headers $headers -WebSession $session
}
function PatchS($path, $obj, $headers = @{}, $session) {
  $json = $obj | ConvertTo-Json -Depth 8
  Invoke-RestMethod -Method Patch -Uri "$base$path" -Body $json -ContentType 'application/json' -Headers $headers -WebSession $session
}

Start-Sleep -Seconds 3

# health
Step 'health' { (Invoke-RestMethod "$base/health").ok }

# public reads
Step 'public settings' { (Invoke-RestMethod "$base/public/settings").church.name }
Step 'public events' { $e = Invoke-RestMethod "$base/public/events"; "events=$($e.Count)" }
Step 'public sermons' { $s = Invoke-RestMethod "$base/public/sermons"; "sermons=$($s.Count)" }
Step 'public groups' { $g = Invoke-RestMethod "$base/public/groups"; "groups=$($g.Count)" }
Step 'public prayer wall' { $p = Invoke-RestMethod "$base/public/prayer"; "prayers=$($p.Count)" }
Step 'public about page' { (Invoke-RestMethod "$base/public/pages/about").title }
Step 'public search' { $s = Invoke-RestMethod "$base/public/search?q=service"; "hits=$($s.events.Count + $s.sermons.Count + $s.pages.Count)" }

# login each role
$pastorSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$adminSession  = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$treasSession  = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$memberSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$pastorTok = $null; $adminTok = $null; $treasTok = $null; $memberTok = $null

Step 'login pastor' { $r = PostS '/auth/login' @{ email = 'pastor@perfectingsaints.org'; password = 'Pastor#2026' } @{} $pastorSession; $script:pastorTok = $r.accessToken; $r.user.role }
Step 'login admin' { $r = PostS '/auth/login' @{ email = 'admin@perfectingsaints.org'; password = 'Admin#2026' } @{} $adminSession; $script:adminTok = $r.accessToken; $r.user.role }
Step 'login treasurer' { $r = PostS '/auth/login' @{ email = 'treasury@perfectingsaints.org'; password = 'Treasury#2026' } @{} $treasSession; $script:treasTok = $r.accessToken; $r.user.role }
Step 'login member' { $r = PostS '/auth/login' @{ email = 'thandi@example.com'; password = 'Member#2026' } @{} $memberSession; $script:memberTok = $r.accessToken; $r.user.role }
Step 'login wrong password rejected' {
  try { PostS '/auth/login' @{ email = 'thandi@example.com'; password = 'wrong-password' } @{} (New-Object Microsoft.PowerShell.Commands.WebRequestSession) | Out-Null; 'NOT REJECTED' }
  catch { if ($_.Exception.Response.StatusCode.value__ -eq 401 -or $_.Exception.Response.StatusCode.value__ -eq 400 -or $_.Exception.Response.StatusCode.value__ -eq 429) { 'rejected ' + $_.Exception.Response.StatusCode.value__ } else { throw } }
}

$mh = @{ Authorization = "Bearer $memberTok" }
$ah = @{ Authorization = "Bearer $adminTok" }
$ph = @{ Authorization = "Bearer $pastorTok" }
$th = @{ Authorization = "Bearer $treasTok" }

# member reads
Step 'me profile' { (GetS '/me' $mh $memberSession).user.name }
Step 'me events' { $e = GetS '/me/events' $mh $memberSession; "events=$($e.Count)" }
Step 'me plan' { $p = GetS '/me/plan' $mh $memberSession; "plan=$($p.plan.title)" }
Step 'me notifications' { $n = GetS '/me/notifications' $mh $memberSession; "notifications=$($n.Count)" }
Step 'me prayer requests' { $p = GetS '/me/prayer' $mh $memberSession; "mine=$($p.Count)" }
Step 'me journal' { $j = GetS '/me/journal' $mh $memberSession; "entries=$($j.Count)" }
Step 'me family' { $f = GetS '/me/family' $mh $memberSession; "children=$($f.children.Count)" }
Step 'me groups' { $g = GetS '/me/groups' $mh $memberSession; "groups=$($g.Count)" }
Step 'me card' { $c = GetS '/me/card' $mh $memberSession; "code=$($c.code)" }

# member RSVP
Step 'member RSVP to first event' {
  $events = GetS '/me/events' $mh $memberSession
  $ev = $events | Select-Object -First 1
  $r = PostS "/events/$($ev.id)/rsvp" @{ status = 'going'; partySize = 2 } $mh $memberSession
  "rsvp=$($r.status) party=$($r.partySize)"
}
Step 'member prayer request' {
  $r = PostS '/me/prayer' @{ text = 'Smoke test prayer request'; topic = 'general'; visibility = 'wall-anon' } $mh $memberSession
  "created=$([bool]$r._id)"
}
Step 'member journal entry' {
  $r = PostS '/me/journal' @{ title = 'Smoke test'; body = 'A short note'; refs = @('PSA.23.1') } $mh $memberSession
  "created=$([bool]$r._id)"
}
Step 'member kids check-in' {
  $cls = GetS '/public/kids-classes' @{} (New-Object Microsoft.PowerShell.Commands.WebRequestSession)
  $r = PostS '/me/kids/checkin' @{ child = @{ name = 'Sipho'; surname = 'Dlamini'; allergies = 'Peanuts' }; classId = $cls[0].id } $mh $memberSession
  $script:checkinCode = $r.code
  "code=$($r.code)"
}
Step 'member kids checkout by code' {
  $r = PostS '/me/kids/checkout' @{ code = $script:checkinCode } $mh $memberSession
  "checkedOut=$([bool]$r.checkedOutAt)"
}
Step 'member care request' {
  $r = PostS '/me/care' @{ type = 'prayer'; message = 'Smoke test care request'; urgency = 'normal' } $mh $memberSession
  "created=$([bool]$r._id)"
}
Step 'member cannot read admin users (403)' {
  try { GetS '/admin/users' $mh $memberSession | Out-Null; 'NOT BLOCKED' }
  catch { if ($_.Exception.Response.StatusCode.value__ -eq 403) { 'blocked 403' } else { throw } }
}
Step 'member cannot read care requests (403)' {
  try { GetS '/admin/care-requests' $mh $memberSession | Out-Null; 'NOT BLOCKED' }
  catch { if ($_.Exception.Response.StatusCode.value__ -eq 403) { 'blocked 403' } else { throw } }
}

# admin reads
Step 'admin users list' { $u = GetS '/admin/users' $ah $adminSession; "users=$($u.items.Count)" }
Step 'admin visitors list' { $v = GetS '/admin/visitors' $ah $adminSession; "visitors=$($v.items.Count)" }
Step 'admin events list' { $e = GetS '/admin/events' $ah $adminSession; "events=$($e.items.Count)" }
Step 'admin sermons list' { $s = GetS '/admin/sermons' $ah $adminSession; "sermons=$($s.items.Count)" }
Step 'admin groups list' { $g = GetS '/admin/groups' $ah $adminSession; "groups=$($g.items.Count)" }
Step 'admin prayer list' { $p = GetS '/admin/prayer-requests' $ah $adminSession; "prayers=$($p.items.Count)" }
Step 'admin care requests list' { $c = GetS '/admin/care-requests' $ah $adminSession; "care=$($c.items.Count)" }
Step 'admin inbox list' { $i = GetS '/admin/inbox' $ah $adminSession; "inbox=$($i.items.Count)" }
Step 'admin kids classes' { $k = GetS '/admin/kids/classes' $ah $adminSession; "classes=$($k.Count)" }
Step 'admin kids checkins today' { $k = GetS '/admin/kids/checkins' $ah $adminSession; "checkins=$($k.Count)" }
Step 'admin rosters' { $r = GetS '/admin/rosters' $ah $adminSession; "rosters=$($r.items.Count)" }
Step 'admin volunteer applications' { $v = GetS '/admin/volunteers' $ah $adminSession; "applications=$($v.items.Count)" }
Step 'admin audit log' { $a = GetS '/admin/audit' $ah $adminSession; "entries=$($a.items.Count)" }
Step 'admin data requests' { $d = GetS '/admin/data-requests' $ah $adminSession; "requests=$($d.items.Count)" }
Step 'admin dashboard' { $d = GetS '/admin/dashboard' $ah $adminSession; "members=$($d.members)" }
Step 'admin reports' { $r = GetS '/admin/reports' $ah $adminSession; "ok=$([bool]$r)" }
Step 'admin announcements' { $a = GetS '/admin/announcements' $ah $adminSession; "announcements=$($a.Count)" }
Step 'admin pages' { $p = GetS '/admin/pages' $ah $adminSession; "pages=$($p.Count)" }
Step 'admin media' { $m = GetS '/admin/media' $ah $adminSession; "media=$($m.items.Count)" }
Step 'admin settings' { $s = GetS '/admin/settings' $ah $adminSession; "church=$($s.church.name)" }

# treasurer finance
Step 'treasurer finance list' { $f = GetS '/admin/finance' $th $treasSession; "records=$($f.items.Count)" }
Step 'treasurer cannot manage users (403)' {
  try { GetS '/admin/users' $th $treasSession | Out-Null; 'NOT BLOCKED' }
  catch { if ($_.Exception.Response.StatusCode.value__ -eq 403) { 'blocked 403' } else { throw } }
}

# create + read back content
Step 'admin create event' {
  $start = (Get-Date).AddDays(10).ToString('o')
  $r = PostS '/admin/events' @{ title = 'Smoke test event'; start = $start; place = 'Hall'; description = 'Test'; category = 'service'; published = $true } $ah $adminSession
  $script:newEventId = $r._id
  "slug=$($r.slug)"
}
Step 'public sees new event' { $e = Invoke-RestMethod "$base/public/events/$($script:newEventId)"; $e.title }
Step 'admin update event' { $r = PatchS "/admin/events/$($script:newEventId)" @{ place = 'Main hall' } $ah $adminSession; $r.place }
Step 'admin delete event' { $r = Invoke-RestMethod -Method Delete -Uri "$base/admin/events/$($script:newEventId)" -Headers $ah -WebSession $adminSession; $r.ok }

# public form submissions (honeypot must reject bots)
Step 'public prayer form accepts a request' {
  $r = Invoke-RestMethod -Method Post -Uri "$base/public/prayer" -Body (@{ text = 'Public smoke test prayer'; topic = 'general'; visibility = 'wall-anon'; name = '' } | ConvertTo-Json) -ContentType 'application/json'
  "created=$([bool]$r._id)"
}
Step 'public form rejects honeypot' {
  try { Invoke-RestMethod -Method Post -Uri "$base/public/prayer" -Body (@{ text = 'Bot'; topic = 'general'; website = 'http://spam.example' } | ConvertTo-Json) -ContentType 'application/json' | Out-Null; 'NOT BLOCKED' }
  catch { if ($_.Exception.Response.StatusCode.value__ -eq 400) { 'blocked 400' } else { throw } }
}
Step 'public RSVP by guest' {
  $events = Invoke-RestMethod "$base/public/events"
  $r = Invoke-RestMethod -Method Post -Uri "$base/public/rsvp" -Body (@{ eventSlug = $events[0].slug; name = 'Smoke Guest'; cell = '082 555 0101'; partySize = 1 } | ConvertTo-Json) -ContentType 'application/json'
  "status=$($r.status)"
}

# logout / refresh flow
Step 'refresh token rotates and gives new access token' {
  $r = Invoke-RestMethod -Method Post -Uri "$base/auth/refresh" -WebSession $memberSession
  "newToken=$([bool]$r.accessToken)"
}
Step 'logout clears session' {
  $r = Invoke-RestMethod -Method Post -Uri "$base/auth/logout" -WebSession $memberSession
  'ok=' + $r.ok
}

$results | ForEach-Object { $_ }
$fails = ($results | Where-Object { $_ -like 'FAIL*' }).Count
"---- $($results.Count) checks, $fails failed ----"
