# Types a path into the native Save dialog owned by the app process tree and confirms it.
param([int]$RootPid,[string]$Target)
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class W {
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern IntPtr SendMessageW(IntPtr h,uint m,IntPtr w,string l);
 [DllImport("user32.dll")] public static extern bool PostMessageW(IntPtr h,uint m,IntPtr w,IntPtr l);
}
"@
$A=[System.Windows.Automation.AutomationElement]; $S=[System.Windows.Automation.TreeScope]
function Cond($p,$v){ New-Object System.Windows.Automation.PropertyCondition($p,$v) }
$end=(Get-Date).AddSeconds(70)
while((Get-Date) -lt $end){
  foreach($w in $A::RootElement.FindAll($S::Children,(Cond $A::ProcessIdProperty $RootPid))){
    $d = if($w.Current.ClassName -eq '#32770'){$w}else{$w.FindFirst($S::Children,(Cond $A::ClassNameProperty '#32770'))}
    if($d){
      $e=$d.FindFirst($S::Descendants,(New-Object System.Windows.Automation.AndCondition((Cond $A::AutomationIdProperty '1001'),(Cond $A::ClassNameProperty 'Edit'))))
      $ok=$d.FindFirst($S::Descendants,(New-Object System.Windows.Automation.AndCondition((Cond $A::AutomationIdProperty '1'),(Cond $A::ClassNameProperty 'Button'))))
      if($e -and $ok){
        Start-Sleep -Milliseconds 400
        [W]::SendMessageW([IntPtr]$e.Current.NativeWindowHandle,0x000C,[IntPtr]::Zero,$Target) | Out-Null; Start-Sleep -Milliseconds 300
        [W]::PostMessageW([IntPtr]$ok.Current.NativeWindowHandle,0x00F5,[IntPtr]::Zero,[IntPtr]::Zero) | Out-Null
        "saved via dialog: $Target"; exit 0 }
    } }
  Start-Sleep -Milliseconds 300 }
"no save dialog appeared"; exit 1
