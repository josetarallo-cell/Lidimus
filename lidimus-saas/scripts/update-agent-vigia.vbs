' Vigia do agente do Lidimus Update: ressobe se a porta 8099 parar de responder.
'
' O agente sobe por um atalho em Inicializar, o que significa que ele só existe
' depois do logon interativo — e que, se morrer no meio do dia, ninguém percebe
' até as 5h da manhã seguinte, quando o WhatsApp avisa que "o agente do host nao
' respondeu" e a promoção do dia se perde.
'
' Registrado como tarefa agendada "Lidimus Update - vigia", a cada 15 minutos,
' na conta do usuário (/IT). Não pode rodar como SYSTEM: o processo que ele sobe
' precisa do perfil carregado para o Git Credential Manager achar a credencial
' do GitHub.

Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

pastaScripts = fso.GetParentFolderName(WScript.ScriptFullName)
agente = pastaScripts & "\update-agent-oculto.vbs"

' Qualquer resposta HTTP serve como prova de vida — inclusive 401, que é o que
' esta chamada sem token deve receber. Só a ausência de resposta (conexão
' recusada ou estouro do prazo) conta como agente fora do ar.
Function agenteResponde(prazoMs)
  agenteResponde = False
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 2000, 2000, prazoMs, prazoMs
  http.open "GET", "http://127.0.0.1:8099/status", False
  http.send
  estado = 0
  estado = http.status
  If Err.Number = 0 And estado > 0 Then agenteResponde = True
  Err.Clear
End Function

' Segunda chance com folga antes de ressubir. Em 27/10/2026 o agente estava de
' pé e não respondeu em 4s — host sob carga (um build Docker come a RAM dos
' 16 GB e tudo fica lento). Um falso "fora do ar" não ressobe nada de útil: o
' agente novo morreria em EADDRINUSE.
If Not agenteResponde(4000) Then
  If Not agenteResponde(30000) Then
    caminhoLog = fso.GetParentFolderName(pastaScripts)
    caminhoLog = fso.GetParentFolderName(caminhoLog) & "\tmp\update-agent.log"

    ' O log fica aberto pelo `>>` do cmd que roda o agente, então abri-lo em
    ' append dá "Permissão negada" (erro 70) enquanto o agente existe. Sem o
    ' On Error isto estourava num diálogo modal do Windows Script Host. E a
    ' trava é ela mesma prova de vida: agente vivo e lento, não morto — ressubir
    ' só criaria um segundo processo que perde a disputa pela porta.
    logTravado = False
    If fso.FileExists(caminhoLog) Then
      On Error Resume Next
      Set arq = fso.OpenTextFile(caminhoLog, 8, False)
      If Err.Number = 0 Then
        arq.WriteLine "[" & Now & "] vigia: agente nao respondeu na 8099, ressubindo"
        arq.Close
      Else
        logTravado = True
      End If
      On Error GoTo 0
    End If

    If Not logTravado Then sh.Run "wscript.exe """ & agente & """", 0, False
  End If
End If
