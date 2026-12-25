# Full-screen test pattern (so the real desktop is not recorded) + scripted cursor movement and clicks.
param([int]$Seconds = 9, [string]$Ready)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class M {
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")] public static extern void mouse_event(uint f,uint x,uint y,uint d,UIntPtr e);
}
"@
[M]::SetProcessDPIAware() | Out-Null
$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$f = New-Object System.Windows.Forms.Form
$f.FormBorderStyle='None'; $f.StartPosition='Manual'; $f.Bounds=$b; $f.TopMost=$true
$f.BackColor=[System.Drawing.Color]::FromArgb(32,64,128); $f.Text='E2E pattern'; $f.ShowInTaskbar=$false
$l = New-Object System.Windows.Forms.Label
$l.AutoSize=$true; $l.ForeColor='White'; $l.Font=New-Object System.Drawing.Font('Consolas',48); $l.Location='80,80'
$f.Controls.Add($l)
$colors='Tomato','Gold','LimeGreen'; $pts=@(@(0.25,0.35),@(0.7,0.3),@(0.6,0.75)); $btn=@()
for($i=0;$i -lt 3;$i++){ $x=New-Object System.Windows.Forms.Button; $x.BackColor=$colors[$i]; $x.Text="Target $($i+1)"
 $x.Size='220,110'; $x.Location=New-Object System.Drawing.Point([int]($b.Width*$pts[$i][0]-110),[int]($b.Height*$pts[$i][1]-55)); $x.Add_Click({ $this.Text='Clicked' }); $f.Controls.Add($x); $btn+=$x }
$sw=[Diagnostics.Stopwatch]::StartNew(); $script:done=@{}
$t=New-Object System.Windows.Forms.Timer; $t.Interval=16
$t.Add_Tick({
 $s=$sw.Elapsed.TotalSeconds; $l.Text='t = {0:N2}s' -f $s
 if($s -gt $Seconds){ $f.Close(); return }
 if($s -lt 0.7){ return }
 $c=[Math]::Floor(($s-0.7)/7.8); $leg=(($s-0.7)%7.8)/2.6; $i=[Math]::Min([int][Math]::Floor($leg),2); $u=[Math]::Min(($leg-$i)*1.8,1); $u=$u*$u*(3-2*$u)
 $from= if($i -eq 0){@(0.5,0.9)}else{$pts[$i-1]}; $to=$pts[$i]
 [M]::SetCursorPos([int]($b.X+$b.Width*($from[0]+($to[0]-$from[0])*$u)),[int]($b.Y+$b.Height*($from[1]+($to[1]-$from[1])*$u))) | Out-Null
 if($u -ge 1 -and -not $script:done["$c-$i"]){ $script:done["$c-$i"]=1; [M]::mouse_event(2,0,0,0,[UIntPtr]::Zero); [M]::mouse_event(4,0,0,0,[UIntPtr]::Zero) }
})
$f.Add_Shown({ $f.Activate(); if($Ready){ Set-Content $Ready 'ok' }; $sw.Restart(); $t.Start() })
[System.Windows.Forms.Application]::Run($f)
