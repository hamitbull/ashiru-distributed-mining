const $ = id => document.getElementById(id);
const state = { base: "", token: "" };
function notice(message, kind="") { $("notice").textContent=message; $("notice").className="notice "+kind; }
async function api(path) {
  const response=await fetch(state.base+path,{headers:{Authorization:"Bearer "+state.token}});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error||"API error "+response.status);
  return data;
}
function addCell(row, main, sub="") {
  const td=document.createElement("td");
  td.textContent=main||"—";
  if(sub){const small=document.createElement("span");small.className="sub";small.textContent=sub;td.append(small);}
  row.append(td);
}
async function refresh() {
  if(!state.base||!state.token){notice("Enter your API URL and control token first.","error");return;}
  notice("Loading network data…");
  try {
    const [summary, result]=await Promise.all([api("/api/dashboard"),api("/api/workers")]);
    $("totalWorkers").textContent=summary.workers?.total??0;
    $("onlineWorkers").textContent=summary.workers?.online??0;
    $("totalTasks").textContent=(summary.tasks||[]).reduce((n,x)=>n+Number(x.total||0),0);
    $("totalMetrics").textContent=summary.metrics?.total_metrics??0;
    const rows=result.workers||[];
    $("workerCount").textContent=rows.length+" nodes";
    $("workers").replaceChildren();
    if(!rows.length){const tr=document.createElement("tr");const td=document.createElement("td");td.colSpan=5;td.className="empty";td.textContent="No workers registered yet.";tr.append(td);$("workers").append(tr);}
    rows.forEach(w=>{
      const tr=document.createElement("tr");
      addCell(tr,w.name||"Unnamed",w.id);
      addCell(tr,w.provider||"—");
      addCell(tr,[w.gpu_name||w.compute_type||"General compute",w.vram_mb?w.vram_mb+" MB VRAM":""].filter(Boolean).join(" · "));
      const td=document.createElement("td");const badge=document.createElement("span");badge.className="status "+(w.status==="online"?"online":"");badge.textContent=w.status==="online"?"Online":"Offline";td.append(badge);tr.append(td);
      addCell(tr,w.last_seen_at||"Never");
      $("workers").append(tr);
    });
    notice("Connected. Dashboard data updated.","good");
  } catch(error){notice(error.message,"error");}
}
$("connect").addEventListener("click",()=>{state.base=$("apiUrl").value.trim().replace(/\/+$/,"");state.token=$("token").value.trim();refresh();});
$("refresh").addEventListener("click",refresh);