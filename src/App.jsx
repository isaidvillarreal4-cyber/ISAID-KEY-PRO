import { useEffect, useState, useCallback } from "react";
import { supabase } from "./lib/supabase";

const theme = {
  bg: "#080d13",
  panel: "#101922",
  border: "#20343e",
  accent: "#00d5b0",
  muted: "#82939e",
  text: "#e8f0f5"
};

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState("INICIO");
  const [licenses, setLicenses] = useState([]);
  const [duration, setDuration] = useState("24");
  const [unit, setUnit] = useState("hours");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [newKey, setNewKey] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session ?? null);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    );

    return () => data.subscription.unsubscribe();
  }, []);

  const request = useCallback(async (body) => {
    const { data, error } = await supabase.functions.invoke(
      "manage-licenses",
      { body }
    );
    if (error) throw new Error(error.message);
    if (data?.error) throw new Error(data.error);
    return data;
  }, []);

  const loadLicenses = useCallback(async () => {
    try {
      setError("");
      const data = await request({ action: "list" });
      setLicenses(data.licenses || []);
    } catch (e) {
      setError(e.message);
    }
  }, [request]);

  useEffect(() => {
    if (session) loadLicenses();
  }, [session, loadLicenses]);

  async function login(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error) setError(error.message);
    setBusy(false);
  }

  async function createKey() {
    const amount = Number(duration);
    const multiplier = unit === "minutes" ? 60 :
      unit === "hours" ? 3600 : 86400;
    const seconds = amount * multiplier;

    if (!Number.isSafeInteger(seconds) || seconds < 60 || seconds > 31536000) {
      setError("La duración debe estar entre 1 minuto y 365 días.");
      return;
    }

    try {
      setBusy(true);
      setError("");
      setMessage("");
      setNewKey("");
      const data = await request({
        action: "create",
        duration_seconds: seconds
      });
      console.log("RESPUESTA DE SUPABASE:", data);
setNewKey(data.key || data.license?.key_preview || "");
setMessage(data.key ? "¡KEY creada correctamente!" : "La función no devolvió la KEY completa.");
      console.log("RESPUESTA:", data);
setNewKey(data.key || data.license?.key_preview || "");
setMessage("¡KEY creada correctamente!");
await loadLicenses();
      await loadLicenses();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function revokeKey(id) {
    if (!confirm("¿Seguro que quieres revocar esta licencia?")) return;
    try {
      setBusy(true);
      setError("");
      await request({ action: "revoke", id });
      setMessage("Licencia revocada correctamente.");
      await loadLicenses();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyKey(key) {
    await navigator.clipboard.writeText(key);
    setMessage("Clave copiada.");
  }

  async function logout() {
    await supabase.auth.signOut();
    setLicenses([]);
  }

  const active = licenses.filter(x => x.status === "active").length;
  const expired = licenses.filter(x => x.status === "expired").length;
  const revoked = licenses.filter(x => x.status === "revoked").length;

  const filtered = licenses.filter(x =>
    x.key_preview.toLowerCase().includes(search.toLowerCase())
  );

  const card = {
    background: theme.panel,
    border: `1px solid ${theme.border}`,
    borderRadius: 14,
    padding: 18
  };

  const button = {
    background: theme.accent,
    color: "#031714",
    border: 0,
    borderRadius: 9,
    padding: "12px 16px",
    fontWeight: "bold",
    cursor: "pointer"
  };

  const input = {
    width: "100%",
    padding: 13,
    marginTop: 9,
    borderRadius: 8,
    border: `1px solid ${theme.border}`,
    background: "#080d13",
    color: "white",
    boxSizing: "border-box"
  };

  if (loading) return <main style={{background:theme.bg,color:"white",minHeight:"100vh",padding:30}}>Cargando ISAID KEY PRO...</main>;

  if (!session) {
    return (
      <main style={{
        minHeight:"100vh", background:theme.bg, color:theme.text,
        display:"grid", placeItems:"center", padding:20,
        fontFamily:"Arial"
      }}>
        <form onSubmit={login} style={{...card,width:"100%",maxWidth:390,boxSizing:"border-box"}}>
          <h2>ISAID <span style={{color:theme.accent}}>KEY PRO</span></h2>
          <p style={{color:theme.muted}}>ACCESO DE ADMINISTRADOR</p>
          <input style={input} type="email" placeholder="Correo electrónico"
            value={email} onChange={e=>setEmail(e.target.value)} required />
          <input style={input} type="password" placeholder="Contraseña"
            value={password} onChange={e=>setPassword(e.target.value)} required />
          {error && <p style={{color:"#ff929b"}}>{error}</p>}
          <button style={{...button,width:"100%",marginTop:18}} disabled={busy}>
            {busy ? "CONECTANDO..." : "INICIAR SESIÓN"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main style={{
      minHeight:"100vh", background:theme.bg, color:theme.text,
      fontFamily:"Arial", padding:18, boxSizing:"border-box"
    }}>
      <header style={{
        display:"flex",justifyContent:"space-between",
        alignItems:"center",flexWrap:"wrap",gap:12,
        borderBottom:`1px solid ${theme.border}`,paddingBottom:18
      }}>
        <h2>ISAID <span style={{color:theme.accent}}>KEY PRO</span></h2>
        <button onClick={logout} style={{
          background:"#26343d",color:"white",border:0,
          padding:11,borderRadius:8
        }}>CERRAR SESIÓN</button>
      </header>

      <nav style={{display:"flex",gap:10,margin:"20px 0",flexWrap:"wrap"}}>
        {["INICIO","KEYS"].map(item=>(
          <button key={item} onClick={()=>{setPage(item);setError("");}}
            style={{
              padding:"12px 20px",borderRadius:8,border:0,
              background:page===item?theme.accent:"#182630",
              color:page===item?"#031714":"white",fontWeight:"bold"
            }}>{item}</button>
        ))}
      </nav>

      {error && <p style={{color:"#ff929b"}}>{error}</p>}
      {message && <p style={{color:theme.accent}}>{message}</p>}

      {page==="INICIO" && (
        <>
          <h2>Panel principal</h2>
          <p style={{color:theme.muted}}>Resumen de tus licencias</p>
          <div style={{
            display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",
            gap:12,marginTop:20
          }}>
            {[
              ["TOTAL",licenses.length],
              ["ACTIVAS",active],
              ["EXPIRADAS",expired],
              ["REVOCADAS",revoked]
            ].map(([label,value])=>(
              <div key={label} style={card}>
                <p style={{color:theme.muted,fontSize:12}}>{label}</p>
                <h2 style={{color:theme.accent,fontSize:30}}>{value}</h2>
              </div>
            ))}
          </div>
          <button style={{...button,marginTop:20}} onClick={()=>setPage("KEYS")}>
            ADMINISTRAR KEYS
          </button>
        </>
      )}

      {page==="KEYS" && (
        <>
          <h2>Administrar KEYS</h2>
          <section style={card}>
            <h3>CREAR NUEVA KEY</h3>
            <label>Duración</label>
            <input style={input} type="number" min="1" max="525600"
              value={duration} onChange={e=>setDuration(e.target.value)} />
            <select style={input} value={unit} onChange={e=>setUnit(e.target.value)}>
              <option value="minutes">Minutos</option>
              <option value="hours">Horas</option>
              <option value="days">Días</option>
            </select>
            <button style={{...button,width:"100%",marginTop:16}}
              disabled={busy} onClick={createKey}>
              {busy?"PROCESANDO...":"GENERAR KEY"}
            </button>

            {newKey && (
              <div style={{marginTop:18,padding:14,background:"#071e1b",borderRadius:9}}>
                <p style={{color:theme.accent}}>NUEVA LICENCIA</p>
                <strong style={{wordBreak:"break-all"}}>{newKey}</strong>
                <button style={{...button,width:"100%",marginTop:12}}
                  onClick={()=>copyKey(newKey)}>COPIAR KEY</button>
              </div>
            )}
          </section>

          <section style={{...card,marginTop:18}}>
            <h3>LISTA DE LICENCIAS</h3>
            <input style={input} placeholder="Buscar por vista previa..."
              value={search} onChange={e=>setSearch(e.target.value)} />
            <button style={{...button,marginTop:12}}
              onClick={loadLicenses}>ACTUALIZAR LISTA</button>

            {filtered.length===0 && <p style={{color:theme.muted}}>No hay licencias para mostrar.</p>}

            {filtered.map(item=>(
              <article key={item.id} style={{
                borderTop:`1px solid ${theme.border}`,padding:"15px 0",
                marginTop:12
              }}>
                <strong>{item.key_preview}</strong>
                <p style={{color:theme.muted,fontSize:13}}>
                  Duración: {item.duration_seconds/3600} horas
                </p>
                <p style={{
                  color:item.status==="active"?theme.accent:
                    item.status==="expired"?"#e9b45c":"#ff929b"
                }}>Estado: {item.status==="active"?"ACTIVA":
                  item.status==="expired"?"EXPIRADA":"REVOCADA"}</p>
                <p style={{color:theme.muted,fontSize:12}}>
                  Vence: {new Date(item.expires_at).toLocaleString()}
                </p>
                {item.status==="active" && (
                  <button onClick={()=>revokeKey(item.id)} style={{
                    background:"#54252d",color:"#ffb3bc",border:0,
                    padding:10,borderRadius:8
                  }}>REVOCAR</button>
                )}
              </article>
            ))}
          </section>
        </>
      )}
      <footer style={{color:theme.muted,textAlign:"center",padding:25,fontSize:12}}>
        ISAID KEY PRO · Administración de licencias
      </footer>
    </main>
  );
}
