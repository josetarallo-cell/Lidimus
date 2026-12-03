' Sobe o túnel SSH reverso para a VPS (scripts/tunel-vps.mjs) sem janela.
'
' Mesmo arranjo do agente (update-agent-oculto.vbs): atalho em Inicializar e
' religado pelo vigia. Precisa da conta do usuário, porque o ssh usa a chave
' carregada no ssh-agent do Windows, que é por usuário.
'
' O log é escrito pelo próprio Node (tmp\tunel-vps.log), não por redirecionamento
' do cmd: assim o arquivo não fica travado e o vigia pode conferi-lo.
' Se o túnel estiver desligado na configuração, o Node sai na hora.

Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

' scripts/ -> lidimus-saas/
raizSaas = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
sh.CurrentDirectory = raizSaas
sh.Run "node scripts\tunel-vps.mjs", 0, False
