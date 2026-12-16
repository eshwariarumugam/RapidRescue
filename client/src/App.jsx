import React,{createContext,useContext,useEffect,useState}from"react";
import{Routes,Route,Link,Navigate,useNavigate}from"react-router-dom";
import{io}from"socket.io-client";
import{MapContainer,TileLayer,Marker,Popup}from"react-leaflet";
import L from"leaflet";
const API = import.meta.env.VITE_API_URL || "/api";
const Auth = createContext(null);
const SOCKET = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000");
const icon=L.icon({iconUrl:"https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",shadowUrl:"https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",iconSize:[25,41],iconAnchor:[12,41]});
async function api(path,token,opts={}){const r=await fetch(API+path,{...opts,headers:{"Content-Type":"application/json",...(token?{Authorization:`Bearer ${token}`}:{}) ,...(opts.headers||{})}});const d=await r.json();if(!r.ok)throw Error(d.message||"Something went wrong");return d}
function AuthProvider({children}) {
  const [token,setToken]=useState(localStorage.token||"");
  const [user,setUser]=useState(null);
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    if(token){
      api("/auth/me",token)
        .then(d=>setUser(d.user))
        .catch(()=>{
          localStorage.removeItem("token");
          setToken("");
          setUser(null);
        })
        .finally(()=>setLoading(false));
    }else{
      setLoading(false);
    }
  },[token]);

  const login=async(data)=>{
    const d=await api("/auth/login","",{
      method:"POST",
      body:JSON.stringify(data)
    });

    localStorage.token=d.token;
    setToken(d.token);
    setUser(d.user);

    return d.user;
  };

  const register=async(data)=>{
    const d=await api("/auth/register","",{
      method:"POST",
      body:JSON.stringify(data)
    });

    localStorage.token=d.token;
    setToken(d.token);
    setUser(d.user);

    return d.user;
  };

  const logout=()=>{
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
  };

  return (
    <Auth.Provider value={{
      token,user,loading,login,register,logout,setUser
    }}>
      {children}
    </Auth.Provider>
  );
}const useAuth=()=>useContext(Auth);
function Guard({roles,children}){const{user,loading}=useAuth();if(loading)return <p className="center">Loading…</p>;if(!user)return <Navigate to="/login"/>;if(roles&&!roles.includes(user.role))return <Navigate to="/"/>;return children}
function Shell({children}) {
  const {user,logout}=useAuth();

  if(user?.role==="technician"){
    return (
      <div className="technician-layout">
        <aside className="tech-sidebar">
          <Link to="/technician" className="tech-brand">
            ⚡ RapidRescue
            <small>TECHNICIAN PANEL</small>
          </Link>

          <div className="tech-user">
            <div className="tech-avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <b>{user.name}</b>
              <small>Service Professional</small>
            </div>
          </div>

          <p className="sidebar-label">WORKSPACE</p>

          <nav className="tech-nav">
  <Link to="/technician">▦ Dashboard</Link>
  <Link to="/technician/availability">◉ Availability</Link>
  <Link to="/technician/services">🔧 My Services</Link>
  <Link to="/technician/jobs">▤ Assigned Jobs</Link>
  <Link to="/profile">⚙ My Profile</Link>
</nav>

          <div className="tech-sidebar-bottom">
            <button onClick={logout}>↪ Sign out</button>
          </div>
        </aside>

        <div className="tech-main">
          <header className="tech-topbar">
            <div>
              <b>Technician Workspace</b>
              <small>Manage your service operations</small>
            </div>
            <span>Welcome, {user.name}</span>
          </header>

          <main className="tech-content">
            {children}
          </main>
        </div>
      </div>
    );
  }

  return (
    <>
      <header>
        <Link className="brand" to={user?.role==="admin"?"/admin":"/"}>
          ⚡ RapidRescue
        </Link>

        <nav>
          {user ? (
            <>
              <span className="muted">Hi, {user.name}</span>

              {user.role==="customer" && <>
                <Link to="/request">New emergency</Link>
                <Link to="/history">My requests</Link>
                <Link to="/profile">My profile</Link>
              </>}

              {user.role==="admin" &&
                <Link to="/admin">Admin dashboard</Link>
              }

              <button className="outline small" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link className="navbtn" to="/register">
                Create account
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>{children}</main>

      <footer>
        RapidRescue · Emergency home service dispatch · Demo project
      </footer>
    </>
  );
}function Home() {
  const { user } = useAuth();

  const services = [
  {
    icon: "🔧",
    name: "Plumbing",
    desc: "Leaks, pipes and tap repairs",
    image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=600"
  },
  {
    icon: "⚡",
    name: "Electrical",
    desc: "Wiring, switches and power issues",
    image: "https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=600"
  },
  {
    icon: "❄️",
    name: "AC Repair",
    desc: "Cooling and AC maintenance",
    image: "https://images.unsplash.com/photo-1792799881226-e841c0f9c125?auto=format&fit=crop&w=600&q=80"
  },
  {
    icon: "🧰",
    name: "Appliance Repair",
    desc: "Home appliance services",
    image: "https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=600"
  }
];

  const steps = [
    { number: "01", title: "Raise a request", desc: "Tell us what service you need and share your location." },
    { number: "02", title: "Smart matching", desc: "Our system finds a suitable nearby available technician." },
    { number: "03", title: "Technician accepts", desc: "The selected technician receives and accepts your job." },
    { number: "04", title: "Get it resolved", desc: "Track the service until the work is completed." }
  ];

  return (
    <div className="home-page">

      {/* HERO SECTION */}
      <section className="market-hero">
        <div className="hero-content">
          <span className="pill">YOUR NEIGHBOURHOOD SERVICE NETWORK</span>

          <h1>
            Home problems?
            <br />
            <em>Help is closer than you think.</em>
          </h1>

          <p>
            Connect with skilled, available technicians near you.
            Request a service and let RapidRescue find the right professional.
          </p>

          <div className="row wrap">
            {!user ? (
              <>
                <Link className="btn" to="/register">
                  Find a technician →
                </Link>
                <Link className="outline" to="/login">
                  Sign in
                </Link>
              </>
            ) : user.role === "customer" ? (
              <>
                <Link className="btn" to="/request">
                  Request a service →
                </Link>
                <Link className="outline" to="/history">
                  My requests
                </Link>
              </>
            ) : user.role === "technician" ? (
              <Link className="btn" to="/technician">
                Open technician desk →
              </Link>
            ) : (
              <Link className="btn" to="/admin">
                Open admin dashboard →
              </Link>
            )}
          </div>

          <div className="hero-trust">
            <div><b>Multiple</b><span>Service providers</span></div>
            <div><b>Smart</b><span>Technician matching</span></div>
            <div><b>Live</b><span>Request updates</span></div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-icon">🏠</div>
          <span className="floating-tag tag-one">📍 Nearby technicians</span>
          <span className="floating-tag tag-two">✓ Smart dispatch</span>

          <div className="dispatch-preview">
            <div className="between">
              <b>Service request</b>
              <span className="status online">Matching</span>
            </div>
            <div className="preview-line">
              <span>🔧</span>
              <div>
                <b>Finding your technician</b>
                <small>Checking skills and availability</small>
              </div>
            </div>
            <div className="preview-line">
              <span>📍</span>
              <div>
                <b>Location-based matching</b>
                <small>Searching nearby professionals</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="home-section">
        <div className="section-heading">
          <span className="pill">SERVICES</span>
          <h2>What do you need help with?</h2>
          <p>Choose a service and connect with a suitable professional.</p>
        </div>

        <div className="service-grid">
          {services.map(service => (
            <Link
              to={user?.role === "customer" ? "/request" : "/register"}
              className="service-card"
              key={service.name}
            >
              <img
              src={service.image}
              alt={service.name}
              className="service-image"
              />
              <h3>{service.name}</h3>
              <p>{service.desc}</p>
              <span className="service-arrow">Explore →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="home-section how-section">
        <div className="section-heading">
          <span className="pill">SIMPLE PROCESS</span>
          <h2>How RapidRescue works</h2>
          <p>From your request to the right technician, in a few simple steps.</p>
        </div>

        <div className="steps-grid">
          {steps.map(step => (
            <div className="step-card" key={step.number}>
              <span>{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* WHY RAPIDRESCUE */}
      <section className="home-section benefits-section">
        <div className="section-heading">
          <span className="pill">WHY RAPIDRESCUE</span>
          <h2>A smarter way to find home services.</h2>
        </div>

        <div className="benefit-grid">
          <div className="benefit-card">
            <span>📍</span>
            <h3>Nearby professionals</h3>
            <p>Find technicians based on their location and availability.</p>
          </div>

          <div className="benefit-card">
            <span>🎯</span>
            <h3>Smart dispatch</h3>
            <p>Match service requests with technicians who have the right skills.</p>
          </div>

          <div className="benefit-card">
            <span>📱</span>
            <h3>Track your requests</h3>
            <p>Follow your service request and see status updates.</p>
          </div>
        </div>
      </section>

      {/* TECHNICIAN JOIN SECTION */}
      {!user && (
        <section className="technician-banner">
          <div>
            <span className="pill">FOR SERVICE PROFESSIONALS</span>
            <h2>Are you a skilled technician?</h2>
            <p>
              Join the RapidRescue network, connect with customers
              nearby and receive service opportunities.
            </p>
          </div>

          <Link className="btn technician-btn" to="/register">
            Join as a technician →
          </Link>
        </section>
      )}

    </div>
  );
}
function Login(){
  const {login}=useAuth();
  const nav=useNavigate();
  const [form,set]=useState({email:"",password:""});
  const [err,E]=useState("");

  return (
    <AuthCard title="Welcome back" sub="Sign in to continue">
      <form onSubmit={async e=>{
        e.preventDefault();

        try{
          const loggedUser=await login(form);

          if(loggedUser.role==="technician"){
            nav("/technician");
          }
          else if(loggedUser.role==="admin"){
            nav("/admin");
          }
          else{
            nav("/");
          }

        }catch(x){
          E(x.message);
        }
      }}>
        <Field label="Email" type="email" value={form.email}
          onChange={v=>set({...form,email:v})}/>

        <PasswordField
  label="Password"
  value={form.password}
  onChange={v => set({...form, password:v})}
/>

        {err&&<p className="error">{err}</p>}

        <button className="btn full">Sign in</button>
      </form>

      <p className="muted center">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthCard>
  );
}
function Register(){
  const {register}=useAuth();
  const nav=useNavigate();

  const [f,S]=useState({
    name:"",
    email:"",
    phone:"",
    password:"",
    role:"customer",
    skills:[]
  });

  const [err,E]=useState("");

  const skills=[
    "Plumbing",
    "Electrical",
    "AC Repair",
    "Appliance Repair"
  ];

  const toggle=s=>{
    S({
      ...f,
      skills:f.skills.includes(s)
        ?f.skills.filter(x=>x!==s)
        :[...f.skills,s]
    });
  };

  return (
    <AuthCard
      title="Create your account"
      sub="Choose how you will use RapidRescue"
    >
      <form onSubmit={async e=>{
        e.preventDefault();

        try{
          const newUser=await register(f);

          if(newUser.role==="technician"){
            nav("/technician");
          }else{
            nav("/");
          }
        }catch(x){
          E(x.message);
        }
      }}>
        <Field label="Full name" value={f.name}
          onChange={v=>S({...f,name:v})}/>

        <Field label="Email" type="email" value={f.email}
          onChange={v=>S({...f,email:v})}/>

        <Field label="Phone" value={f.phone}
          onChange={v=>S({...f,phone:v})}/>

        <PasswordField
  label="Password (minimum 8 characters)"
  value={f.password}
  onChange={v => S({...f, password:v})}
/>
        <label>
          Account type
          <select
            value={f.role}
            onChange={e=>S({
              ...f,
              role:e.target.value,
              skills:[]
            })}
          >
            <option value="customer">Customer</option>
            <option value="technician">Technician</option>
          </select>
        </label>

        {f.role==="technician" && (
          <div className="field">
            <label>Services you can handle</label>

            <div className="checks">
              {skills.map(s=>(
                <label key={s}>
                  <input
                    type="checkbox"
                    checked={f.skills.includes(s)}
                    onChange={()=>toggle(s)}
                  />
                  {s}
                </label>
              ))}
            </div>

            <small className="muted">
              Technician accounts start offline until location
              and availability are set.
            </small>
          </div>
        )}

        {err&&<p className="error">{err}</p>}

        <button className="btn full">
          Create account
        </button>
      </form>
    </AuthCard>
  );
}
function AuthCard({title,sub,children}){return <div className="authwrap"><div className="authcard"><h2>{title}</h2><p className="muted">{sub}</p>{children}</div></div>}
function Field({label,value,onChange,type="text",required=true}){return <label className="field">{label}<input required={required} type={type} value={value} onChange={e=>onChange(e.target.value)}/></label>}
function PasswordField({ label, value, onChange }) {
  const [show, setShow] = useState(false);

  return (
    <label className="field">
      {label}

      <div style={{ position: "relative" }}>
        <input
          required
          type={show ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{ paddingRight: "45px" }}
        />

        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? "Hide password" : "Show password"}
          style={{
            position: "absolute",
            right: "10px",
            top: "50%",
            transform: "translateY(-50%)",
            border: "none",
            background: "transparent",
            cursor: "pointer",
            fontSize: "18px"
          }}
        >
          {show ? "🙈" : "👁️"}
        </button>
      </div>
    </label>
  );
}
function LocationPicker({ location, onLocationChange }) {
  return (
    <div style={{ marginTop: "16px" }}>
      <h3>Confirm your service location</h3>

      <p className="muted">
        Drag the marker to adjust your exact service location.
      </p>

      <MapContainer
        key={`${location.lat}-${location.lng}`}
        center={[location.lat, location.lng]}
        zoom={16}
        scrollWheelZoom={true}
        style={{
          height: "350px",
          width: "100%",
          borderRadius: "12px",
          zIndex: 1
        }}
      >
        <TileLayer
  attribution='&copy; OpenStreetMap contributors'
  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
/>


        <Marker
          position={[location.lat, location.lng]}
          icon={icon}
          draggable={true}
          eventHandlers={{
            dragend: async (e) => {
              const position = e.target.getLatLng();

              onLocationChange({
                lat: position.lat,
                lng: position.lng
              });
            }
          }}
        >
          <Popup>
            Your service location
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
function RequestPage() {
  const { token } = useAuth();
  const nav = useNavigate();

  const [f, S] = useState({
    category: "Plumbing",
    description: "",
    address: "",
    priority: "Urgent"
  });

  const [loc, Lc] = useState(null);
  const [locating, SetLocating] = useState(false);
  const [err, E] = useState("");

  // Detect GPS and automatically fill the service address
  const locate = () => {
    if (!navigator.geolocation) {
      E("Geolocation is not supported by this browser.");
      return;
    }

    SetLocating(true);
    E("");

    navigator.geolocation.getCurrentPosition(
      async p => {
        const location = {
          lat: p.coords.latitude,
          lng: p.coords.longitude
        };
        console.log("Detected latitude:", p.coords.latitude);
        console.log("Detected longitude:", p.coords.longitude);
        console.log("GPS accuracy:", p.coords.accuracy, "metres");

        Lc(location);

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${location.lat}&lon=${location.lng}`
          );

          if (!response.ok) {
            throw new Error("Address lookup failed");
          }

          const data = await response.json();

          S(prev => ({
            ...prev,
            address: data.display_name || ""
          }));

          if (!data.display_name) {
            E("Address could not be identified. Please enter it manually.");
          }

        } catch (error) {
          E("Could not retrieve your address. Please enter it manually.");
        } finally {
          SetLocating(false);
        }
      },

      error => {
        SetLocating(false);

        if (error.code === 1) {
          E("Please allow location permission.");
        } else {
          E("Unable to detect your location. Please try again.");
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000
      }
    );
  };

  return (
    <section className="narrow">
      <h1>Raise an emergency</h1>

      <p className="muted">
        Describe your problem and share your location.
        RapidRescue will find a suitable nearby technician.
      </p>

      <form
        className="panel"
        onSubmit={async e => {
          e.preventDefault();

          try {
            const d = await api("/requests", token, {
              method: "POST",
              body: JSON.stringify({
                ...f,
                location: loc
              })
            });

            sessionStorage.lastRequest = JSON.stringify(d.request);
            nav("/history");

          } catch (x) {
            E(x.message);
          }
        }}
      >

        <label className="field">
          Service category

          <select
            value={f.category}
            onChange={e =>
              S({ ...f, category: e.target.value })
            }
          >
            {[
              "Plumbing",
              "Electrical",
              "AC Repair",
              "Appliance Repair"
            ].map(x => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          Describe the problem

          <textarea
            required
            rows="4"
            value={f.description}
            onChange={e =>
              S({ ...f, description: e.target.value })
            }
            placeholder="Explain the problem you are facing..."
          />
        </label>

        <label className="field">
          Service address

          <textarea
            required
            rows="3"
            value={f.address}
            onChange={e =>
              S({ ...f, address: e.target.value })
            }
            placeholder="Your address will be filled automatically using GPS."
          />
        </label>

        <button
          type="button"
          className="outline"
          onClick={locate}
          disabled={locating}
        >
          {locating ? "Detecting location..." : "◎ Detect my GPS location"}
        </button>
        {loc && (
  <LocationPicker
    location={loc}
    onLocationChange={newLocation => {
      Lc(newLocation);
    }}
  />
)}

        {loc && (
          <p className="success">
            ✓ GPS location captured successfully.
          </p>
        )}

        <label className="field">
          Priority

          <select
            value={f.priority}
            onChange={e =>
              S({ ...f, priority: e.target.value })
            }
          >
            <option>Normal</option>
            <option>Urgent</option>
            <option>Critical</option>
          </select>
        </label>

        <small className="muted">
          Your GPS coordinates are used internally for distance
          calculation and technician matching.
        </small>

        {err && <p className="error">{err}</p>}

        <button
          className="btn full"
          disabled={!loc || !f.address.trim() || locating}
        >
          Submit emergency request →
        </button>

      </form>
    </section>
  );
}

function Status({value}){return <span className={"status "+value.toLowerCase().replaceAll(" ","-")}>{value}</span>}

function MapView({ location, technicianLocation, label = "Customer", technicianName = "Technician" }) {
  if (!location?.lat || !location?.lng) {
    return <p className="muted">Customer location not available.</p>;
  }

  const center = [
    (location.lat + (technicianLocation?.lat || location.lat)) / 2,
    (location.lng + (technicianLocation?.lng || location.lng)) / 2
  ];

  return (
    <MapContainer
      center={center}
      zoom={13}
      scrollWheelZoom={false}
      style={{ height: 300, borderRadius: 12 }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* Customer marker */}
      <Marker position={[location.lat, location.lng]} icon={icon}>
        <Popup>{label}</Popup>
      </Marker>

      {/* Technician marker */}
      {technicianLocation?.lat && technicianLocation?.lng && (
        <Marker position={[technicianLocation.lat, technicianLocation.lng]}>
          <Popup>{technicianName}</Popup>
        </Marker>
      )}
    </MapContainer>
  );
}

function History() {
  const { token } = useAuth();
  const [rows, R] = useState([]);
  const [err, E] = useState("");

  const load = () => {
    api("/requests/mine", token)
      .then(d => R(d.requests))
      .catch(e => E(e.message));
  };

  useEffect(() => {
    load();

    SOCKET.on("request:update", load);

    return () => SOCKET.off("request:update", load);
  }, [token]);

  return (
    <section>
      <h1>Service history</h1>
      <p className="muted">
        Your requests, service progress and final invoices.
      </p>

      {err && <p className="error">{err}</p>}

      {rows.length === 0 ? (
        <div className="empty">
          No service requests yet.
          <Link to="/request">Raise your first request</Link>
        </div>
      ) : (
        <div className="cards">
          {rows.map(r => (
            <article className="panel" key={r._id}>

              <div className="between">
                <h3>{r.category}</h3>
                <Status value={r.status} />
              </div>

              <p>{r.description}</p>

              <p className="muted">
                📍 {r.address}
              </p>

              <p>
                <b>Technician:</b>{" "}
                {r.technician?.name ||
                  "Searching for an available technician"}
              </p>

              {r.etaMinutes != null && (
                <p>
                  <b>Estimated arrival:</b>{" "}
                  {r.etaMinutes} minutes · {r.distanceKm} km away
                </p>
              )}

              {/* SERVICE TRACKING MAP */}
              {r.technician?.location && r.location && (
                <div className="map-section">
                  <h3>Service tracking map</h3>

                  <MapView
                    location={r.location}
                    technicianLocation={r.technician.location}
                    label="Customer location"
                    technicianName={r.technician.name}
                  />

                  <p className="muted">
                    📍 Customer location | 🔧 Technician location
                  </p>
                </div>
              )}

              {/* FINAL INVOICE */}
              {r.billStatus === "Finalized" && (
                <div className="panel" style={{ marginTop: "20px" }}>

                  <h2>🧾 Final Invoice</h2>

                  <p className="success">
                    ✓ Invoice generated successfully
                  </p>

                  <p>
                    <b>Labour charge:</b> ₹{r.labourCharge}
                  </p>

                  <p>
                    <b>Travel charge:</b> ₹{r.travelCharge}
                  </p>

                  <p>
                    <b>Platform fee:</b> ₹{r.platformFee}
                  </p>

                  <h4>Parts used</h4>

                  {r.partsUsed?.length > 0 ? (
                    r.partsUsed.map((part, index) => (
                      <p key={index}>
                        {part.name} × {part.quantity} =
                        ₹{part.total}
                      </p>
                    ))
                  ) : (
                    <p className="muted">No additional parts used.</p>
                  )}

                  <hr />

                  <p>
                    <b>Actual working time:</b>{" "}
                    {r.actualHours} hours {r.actualMinutes} minutes
                  </p>

                  <h2>
                    Final Total: ₹{r.finalTotal}
                  </h2>

                  <small className="muted">
                    Bill status: {r.billStatus}
                  </small>

                </div>
              )}

              <small className="muted">
                {new Date(r.createdAt).toLocaleString()}
              </small>

              {r.status !== "Completed" &&
                r.status !== "Cancelled" && (
                  <button
                    className="outline small"
                    onClick={async () => {
                      if (confirm("Cancel this request?")) {
                        await api(
                          `/requests/${r._id}/status`,
                          token,
                          {
                            method: "PATCH",
                            body: JSON.stringify({
                              status: "Cancelled"
                            })
                          }
                        );

                        load();
                      }
                    }}
                  >
                    Cancel request
                  </button>
                )}

              <div className="timeline">
                {r.statusLog?.map((x, i) => (
                  <span key={i}>{x.status}</span>
                ))}
              </div>

            </article>
          ))}
        </div>
      )}
    </section>
  );
}function Technician({ page = "dashboard" }) {
  const { token, user, setUser } = useAuth();

  const [jobs, J] = useState([]);
  const [loc, L] = useState(user.location || null);
  const [locationAddress, LA] = useState("");
  const [err, E] = useState("");
  const [available, A] = useState(user.available);
  const [savingAvailability, SA] = useState(false);
  const [completionJob, CJ] = useState(null);
const [actualHours, AH] = useState("0");
const [actualMinutes, AM] = useState("0");
const [partsUsed, PU] = useState([]);
const [partName, PN] = useState("");
const [partQuantity, PQ] = useState("1");
const [partPrice, PP] = useState("");


  const [catalog, C] = useState({});
  const [services, S] = useState([]);
  const [selectedServices, SS] = useState({});
  const [category, Cat] = useState(user.skills?.[0] || "");
  const [serviceName, N] = useState("");
  const [description, D] = useState("");
  const [price, P] = useState("");
  const [serviceMode, M] = useState("predefined");

  const load = () => {
    api("/requests/mine", token)
      .then(d => J(d.requests))
      .catch(x => E(x.message));
  };

  const loadServices = async () => {
    try {
      const c = await api("/technicians/service-catalog", token);
      C(c.catalog);

      const s = await api("/technicians/services", token);
      S(s.services);
    } catch (x) {
      E(x.message);
    }
  };

  useEffect(() => {
    load();
    loadServices();

    SOCKET.on("request:update", load);

    return () => SOCKET.off("request:update", load);
  }, []);

  // Sync availability and location with AuthProvider
  useEffect(() => {
  A(!!user.available);
  L(user.location || null);
}, [user.available, user.location]);

 
// DETECT TECHNICIAN LOCATION, SAVE GPS AND GET READABLE ADDRESS

const getLoc = () => {
  if (!navigator.geolocation) {
    E("Location is not supported by this browser.");
    return;
  }

  E("Detecting your location...");

  navigator.geolocation.getCurrentPosition(
    async p => {
      const newLocation = {
        lat: p.coords.latitude,
        lng: p.coords.longitude
      };

      // 1. Update location in frontend
      L(newLocation);

      LA("Finding your address...");

      try {
        // 2. SAVE GPS LOCATION TO BACKEND / MONGODB
        const d = await api("/technicians/availability", token, {
          method: "PATCH",
          body: JSON.stringify({
            available: available,
            location: newLocation
          })
        });

        // 3. Update technician account information
        setUser(d.user);
        A(d.user.available);

        // 4. Find readable address
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${newLocation.lat}&lon=${newLocation.lng}`
        );

        if (!response.ok) {
          throw new Error("Address lookup failed");
        }

        const data = await response.json();

        LA(data.display_name || "Address unavailable");

        E("GPS location saved successfully.");

      } catch (error) {
        LA("Address unavailable. GPS coordinates are detected.");
        E(error.message || "Could not save technician location.");
      }
    },

    error => {
      if (error.code === 1) {
        E("Please allow location access.");
      } else if (error.code === 2) {
        E("Unable to detect your location.");
      } else {
        E("Location request timed out. Please try again.");
      }
    },

    {
      enableHighAccuracy: true,
      timeout: 15000
    }
  );
};

 

  // SAVE AVAILABILITY AND LOCATION

  const update = async () => {
    try {
      if (!loc) throw Error("Capture your location first");

      const d = await api("/technicians/availability", token, {
        method: "PATCH",
        body: JSON.stringify({
          available,
          location: loc
        })
      });

      setUser(d.user);
      E("");
    } catch (x) {
      E(x.message);
    }
  };
  const changeAvailability = async (value) => {
  try {
    if (value && !loc) {
      throw Error("Please detect your location before going online.");
    }

    SA(true);

    const d = await api("/technicians/availability", token, {
      method: "PATCH",
      body: JSON.stringify({
        available: value,
        location: loc
      })
    });

    A(d.user.available);
    setUser(d.user);
    E("");

  } catch (x) {
    E(x.message);
  } finally {
    SA(false);
  }
};

  // ADD SERVICE

  const addService = async () => {
    try {
      if (!category) throw Error("Select a service category");

      if (!serviceName.trim()) {
        throw Error("Select or enter a service name");
      }

      if (
        price === "" ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 0
      ) {
        throw Error("Enter a valid labour price");
      }

      await api("/technicians/services", token, {
        method: "POST",
        body: JSON.stringify({
          serviceName,
          category,
          description,
          labourCharge: Number(price),
          serviceType: serviceMode
        })
      });

      N("");
      D("");
      P("");
      E("");
      loadServices();
    } catch (x) {
      E(x.message);
    }
  };

  // EDIT SERVICE PRICE

  const editService = async (id, currentPrice) => {
    const newPrice = window.prompt(
      "Enter the new labour price:",
      currentPrice
    );

    if (newPrice === null) return;

    if (
      newPrice.trim() === "" ||
      !Number.isFinite(Number(newPrice)) ||
      Number(newPrice) < 0
    ) {
      E("Enter a valid price");
      return;
    }

    try {
      await api(`/technicians/services/${id}`, token, {
        method: "PATCH",
        body: JSON.stringify({
          labourCharge: Number(newPrice)
        })
      });

      E("");
      loadServices();
    } catch (x) {
      E(x.message);
    }
  };

  // REMOVE SERVICE

  const removeService = async id => {
    if (!window.confirm("Remove this service from your list?")) return;

    try {
      await api(`/technicians/services/${id}`, token, {
        method: "DELETE"
      });

      loadServices();
    } catch (x) {
      E(x.message);
    }
  };

  // UPDATE JOB STATUS

  const changeStatus = async (id, status, extra = {}) => {
  try {
    await api(`/requests/${id}/status`, token, {
      method: "PATCH",
      body: JSON.stringify({
        status,
        ...extra
      })
    });

    load();
    E("");
  } catch (x) {
    E(x.message);
  }
};
  const addPart = () => {
  const quantity = Number(partQuantity);
  const unitPrice = Number(partPrice);

  if (!partName.trim()) {
    E("Enter the part name.");
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    E("Enter a valid quantity.");
    return;
  }

  if (partPrice.trim() === "" || !Number.isFinite(unitPrice) || unitPrice < 0) {
    E("Enter a valid price.");
    return;
  }

  PU(prev => [
    ...prev,
    {
      name: partName.trim(),
      quantity,
      unitPrice,
      total: quantity * unitPrice
    }
  ]);

  PN("");
  PQ("1");
  PP("");
  E("");
};

const finishJob = async () => {
  try {
    await api(`/requests/${completionJob}/status`, token, {
      method: "PATCH",
      body: JSON.stringify({
        status: "Completed",
        actualHours: Number(actualHours),
        actualMinutes: Number(actualMinutes),
        partsUsed
      })
    });

    CJ(null);
    AH("0");
    AM("0");
    PU([]);
    load();
    E("");
  } catch (x) {
    E(x.message);
  }
};

  const activeJobs = jobs.filter(j =>
    !["Completed", "Cancelled"].includes(j.status)
  );

  const completedJobs = jobs.filter(j =>
    j.status === "Completed"
  );

  return (
    <section className="tech-dashboard">

      {err && <p className="error">{err}</p>}

      {/* ================= DASHBOARD PAGE ================= */}

      {page === "dashboard" && (
        <>
          <div className="tech-welcome">
            <div>
              <span className="pill">TECHNICIAN WORKSPACE</span>

              <h1>Welcome, {user.name} 👋</h1>

              <p className="muted">
                Manage your services, availability and customer requests.
              </p>
            </div>

            <span className={`tech-online ${available ? "is-online" : "is-offline"}`}>
              <span className="online-dot"></span>
              {available ? "Online" : "Offline"}
            </span>
          </div>

          <div className="tech-stats">

            <article className="tech-stat">
              <span>📋</span>
              <div>
                <small>Total assigned jobs</small>
                <h2>{jobs.length}</h2>
              </div>
            </article>

            <article className="tech-stat">
              <span>⏳</span>
              <div>
                <small>Active jobs</small>
                <h2>{activeJobs.length}</h2>
              </div>
            </article>

            <article className="tech-stat">
              <span>✓</span>
              <div>
                <small>Completed jobs</small>
                <h2>{completedJobs.length}</h2>
              </div>
            </article>

            <article className="tech-stat">
              <span>🛠️</span>
              <div>
                <small>Services offered</small>
                <h2>{services.length}</h2>
              </div>
            </article>

          </div>
        </>
      )}

      {/* ================= AVAILABILITY PAGE ================= */}

      {page === "availability" && (
        <>
          <div className="tech-section-heading">
            <div>
              <span className="pill">WORK STATUS</span>
              <h2>Availability & Location</h2>

              <p className="muted">
                Manage your working status and service location.
              </p>
            </div>
          </div>

          <div className="panel tech-availability">

            <div>
              <span className="pill">YOUR AVAILABILITY</span>

              <h2>{available ? "You are Online" : "You are Offline"}</h2>

              <p className="muted">
                Turn on availability when you are ready to receive matching jobs.
              </p>

              <div className="tech-location">
                <strong>📍 Your detected address</strong>

                <p>
                  {locationAddress ||
                    (loc
                      ? "Location detected. Address not available yet."
                      : "Location not detected yet.")}
                </p>
              </div>

              {loc && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="outline"
                >
                  View my location on Google Maps
                </a>
              )}
            </div>

            <div className="tech-controls">

              <label className="tech-toggle">
  <input
    type="checkbox"
    checked={available}
    disabled={savingAvailability}
    onChange={e => changeAvailability(e.target.checked)}
  />

  <span>
    {savingAvailability
      ? "Saving..."
      : available
        ? "Available for jobs"
        : "Not available"}
  </span>
</label>

              <button className="outline" onClick={getLoc}>
                ◎ Detect my location
              </button>

            </div>
          </div>
        </>
      )}

      {/* ================= MY SERVICES PAGE ================= */}

      {page === "services" && (
        <>
          <div className="tech-section-heading">
            <div>
              <span className="pill">YOUR BUSINESS</span>

              <h2>My Services</h2>

              <p className="muted">
                Choose the work you provide and set your labour charges.
              </p>
            </div>
          </div>

          <div className="tech-service-layout">

            <div className="panel tech-add-service">

              <h3>＋ Add a service</h3>

              <label className="field">
                Service category

                <select
                  value={category}
                  onChange={e => {
                    Cat(e.target.value);
                    N("");
                  }}
                >
                  <option value="">Choose category</option>

                  {user.skills?.map(skill => (
                    <option key={skill} value={skill}>
                      {skill}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                Choose service type

                <select
                  value={serviceMode}
                  onChange={e => {
                    M(e.target.value);
                    N("");
                    D("");
                  }}
                >
                  <option value="predefined">Standard service</option>
                  <option value="custom">My own service</option>
                </select>
              </label>

              {serviceMode === "predefined" ? (
                <label className="field">
                  Select work

                  <select
                    value={serviceName}
                    onChange={e => N(e.target.value)}
                  >
                    <option value="">Choose a service</option>

                    {(catalog[category] || []).map(item => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <>
                  <label className="field">
                    Custom service name

                    <input
                      value={serviceName}
                      onChange={e => N(e.target.value)}
                      placeholder="Example: Bathroom Pipe Installation"
                    />
                  </label>

                  <label className="field">
                    Work description

                    <textarea
                      rows="3"
                      value={description}
                      onChange={e => D(e.target.value)}
                      placeholder="Describe the work you provide"
                    />
                  </label>
                </>
              )}

              <label className="field">
                Your labour charge (₹)

                <input
                  type="number"
                  min="0"
                  value={price}
                  onChange={e => P(e.target.value)}
                  placeholder="Enter your price"
                />
              </label>

              <button className="btn full" onClick={addService}>
                + Add to my services
              </button>

              <small className="muted">
                This is your labour charge, not necessarily the final customer bill.
              </small>

            </div>

            <div className="tech-offered-services">

              <h3>Services I offer</h3>

              {services.length === 0 ? (
                <div className="empty">
                  <span>🛠️</span>
                  <h3>No services added yet</h3>
                  <p>Add your first service using the form.</p>
                </div>
              ) : (
                <div className="tech-service-list">

                  {services.map(s => (
                    <article className="tech-service-card" key={s._id}>

                      <div>
                        <span className="tech-category">{s.category}</span>

                        <h3>{s.serviceName}</h3>

                        <small className="muted">
                          {s.serviceType === "custom"
                            ? "Custom service"
                            : "Standard service"}
                        </small>
                      </div>

                      <div className="tech-price">
                        ₹{s.labourCharge}
                        <small>Labour</small>
                      </div>

                      <div className="row wrap">

                        <button
                          className="outline small"
                          onClick={() =>
                            editService(s._id, s.labourCharge)
                          }
                        >
                          Edit price
                        </button>

                        <button
                          className="outline small"
                          onClick={() => removeService(s._id)}
                        >
                          Remove
                        </button>

                      </div>

                    </article>
                  ))}

                </div>
              )}

            </div>
          </div>
        </>
      )}

      {/* ================= ASSIGNED JOBS PAGE ================= */}

      {page === "jobs" && (
        <>
          <div className="tech-section-heading">

            <div>
              <span className="pill">CUSTOMER REQUESTS</span>

              <h2>Assigned Jobs</h2>

              <p className="muted">
                View your assigned work and update its progress.
              </p>
            </div>

            <button className="outline" onClick={load}>
              ↻ Refresh jobs
            </button>

          </div>

          {jobs.length === 0 ? (
            <div className="empty tech-empty">
              <span>📭</span>

              <h3>No jobs assigned yet</h3>

              <p>
                New matching customer requests will appear here.
              </p>
            </div>
          ) : (
            <div className="tech-job-grid">

              {jobs.map(j => {

                const hasCoordinates =
                  j.location &&
                  Number.isFinite(Number(j.location.lat)) &&
                  Number.isFinite(Number(j.location.lng));

                const directionsUrl = hasCoordinates
                  ? `https://www.google.com/maps/dir/?api=1&destination=${j.location.lat},${j.location.lng}`
                  : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(j.address || "")}`;

                return (
                  <article className="panel tech-job-card" key={j._id}>

                    <div className="between">
                      <span className="tech-category">{j.category}</span>
                      <Status value={j.status} />
                    </div>

                    <h3>{j.description}</h3>

                    <div className="tech-job-info">

                      <p>
                        <b>Customer:</b>{" "}
                        {j.customer?.name || "Customer"}
                      </p>

                      <p>
                        <b>Phone:</b>{" "}
                        {j.customer?.phone || "Not available"}
                      </p>

                      <p>
                        <b>Address:</b>{" "}
                        {j.address || "Address not available"}
                      </p>

                      <p>
                        <b>Priority:</b> {j.priority}
                      </p>

                    </div>

                    {/* CUSTOMER LOCATION */}

                    <div className="customer-location">

                      <h4>📍 Customer Location</h4>

                      {hasCoordinates ? (
                        <>
                          <MapView
  location={j.location}
  technicianLocation={j.technician?.location}
  label="Customer location"
  technicianName={j.technician?.name || "Technician"}
/>

                          <a
                            className="btn full"
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            📍 Get Directions
                          </a>
                        </>
                      ) : (
                        <div className="tech-empty">
                          <p>
                            Customer GPS location is not available.
                          </p>

                          {j.address && (
                            <a
                              className="btn full"
                              href={directionsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Search address in Google Maps
                            </a>
                          )}
                        </div>
                      )}

                    </div>

                    {/* JOB STATUS BUTTONS */}

                    <div className="tech-job-actions">

                      {j.status === "Assigned" && (
                        <button
                          className="btn full"
                          onClick={() =>
                            changeStatus(j._id, "Accepted")
                          }
                        >
                          Accept job
                        </button>
                      )}

                      {j.status === "Accepted" && (
                        <button
                          className="btn full"
                          onClick={() =>
                            changeStatus(j._id, "On the Way")
                          }
                        >
                          Start travel
                        </button>
                      )}

                      {j.status === "On the Way" && (
  <>
    <label>
      Select service performed
    </label>

    <select
      value={selectedServices[j._id] || ""}
      onChange={e =>
        SS(prev => ({
          ...prev,
          [j._id]: e.target.value
        }))
      }
    >
      <option value="">Choose a service</option>

      {services
        .filter(s => s.category === j.category && s.isActive)
        .map(s => (
          <option key={s._id} value={s._id}>
            {s.serviceName} — ₹{s.labourCharge}
          </option>
        ))}
    </select>

    <button
      className="btn full"
      disabled={!selectedServices[j._id]}
      onClick={() =>
        changeStatus(j._id, "In Progress", {
          serviceId: selectedServices[j._id]
        })
      }
    >
      Arrived · Start work
    </button>
  </>
)}

                      {j.status === "In Progress" && (
  <>
    {completionJob !== j._id ? (
      <button
        className="btn full"
        onClick={() => CJ(j._id)}
      >
        Complete job
      </button>
    ) : (
      <div className="panel">
        <h3>Final Bill Details</h3>

        <label className="field">
          Actual hours worked
          <input
            type="number"
            min="0"
            value={actualHours}
            onChange={e => AH(e.target.value)}
          />
        </label>

        <label className="field">
          Additional minutes
          <input
            type="number"
            min="0"
            max="59"
            value={actualMinutes}
            onChange={e => AM(e.target.value)}
          />
        </label>
<h4>Parts used</h4>

<div style={{
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: "10px",
  marginBottom: "12px",
  width: "100%"
}}>
  <input
    type="text"
    placeholder="Part name"
    value={partName}
    onChange={e => PN(e.target.value)}
    style={{ width: "100%", minWidth: 0, boxSizing: "border-box" }}
  />

  <input
    type="number"
    min="1"
    placeholder="Quantity"
    value={partQuantity}
    onChange={e => PQ(e.target.value)}
    style={{ width: "100%", minWidth: 0, boxSizing: "border-box" }}
  />

  <input
    type="number"
    min="0"
    placeholder="Price (₹)"
    value={partPrice}
    onChange={e => PP(e.target.value)}
    style={{ width: "100%", minWidth: 0, boxSizing: "border-box" }}
  />
</div>

<button
  type="button"
  className="outline"
  onClick={addPart}
>
  + Add part
</button>

{partsUsed.map((part, index) => (
  <div key={index} className="between">
    <p>
      {part.name} × {part.quantity} = ₹{part.total}
    </p>

    <button
      type="button"
      className="outline small"
      onClick={() => PU(prev => prev.filter((_, i) => i !== index))}
    >
      Remove
    </button>
  </div>
))}
        <button className="btn full" onClick={finishJob}>
          Generate Final Bill & Complete Job
        </button>

        <button
          className="outline full"
          onClick={() => CJ(null)}
        >
          Cancel
        </button>
      </div>
    )}
  </>
)}

                      {["Completed", "Cancelled"].includes(j.status) && (
                        <p className="success">
                          {j.status === "Completed"
                            ? "✓ Job completed"
                            : "This request was cancelled"}
                        </p>
                      )}

                    </div>

                  </article>
                );
              })}

            </div>
          )}
        </>
      )}

    </section>
  );
}

  
function Admin(){const{token}=useAuth(),[data,D]=useState({requests:[],technicians:[]}),[stats,S]=useState({}),[err,E]=useState("");const load=()=>Promise.all([api("/requests/active",token),api("/admin/analytics",token)]).then(([a,b])=>{D(a);S(b)}).catch(x=>E(x.message));useEffect(()=>{load();SOCKET.on("request:update",load);SOCKET.on("technician:updated",load);return()=>{SOCKET.off("request:update",load);SOCKET.off("technician:updated",load)}},[]);const redispatch=async id=>{await api(`/requests/${id}/redispatch`,token,{method:"POST"});load()};return <section><div className="between"><div><h1>Operations dashboard</h1><p className="muted">Live overview of emergency dispatch activity.</p></div><button className="outline" onClick={load}>↻ Refresh</button></div>{err&&<p className="error">{err}</p>}<div className="metricgrid">{[["Total requests",stats.total],["Active jobs",stats.active],["Completed",stats.completed],["Technicians",stats.technicians],["Completion rate",`${stats.completionRate||0}%`],["Avg. service time",`${stats.avgServiceMinutes||0} min`]].map(x=><div className="metric"><small>{x[0]}</small><b>{x[1]??0}</b></div>)}</div><h2>Technician workforce</h2><div className="tablewrap"><table><thead><tr><th>Name</th><th>Skills</th><th>Availability</th><th>Last location</th></tr></thead><tbody>{data.technicians.map(t=><tr key={t.id}><td>{t.name}</td><td>{t.skills?.join(", ")}</td><td><Status value={t.available?"Online":"Offline"}/></td><td>{t.location?`${t.location.lat.toFixed(3)}, ${t.location.lng.toFixed(3)}`:"Not shared"}</td></tr>)}</tbody></table></div><h2>Active emergency requests</h2>{data.requests.length===0?<div className="empty">No active requests.</div>:<div className="cards">{data.requests.map(r=><article className="panel" key={r._id}><div className="between"><h3>{r.category} · {r.priority}</h3><Status value={r.status}/></div><p>{r.description}</p><p>Customer: {r.customer?.name} · Technician: {r.technician?.name||"Unassigned"}</p><p className="muted">{r.address} {r.distanceKm?`· ${r.distanceKm} km · ETA ${r.etaMinutes} min`:""}</p><MapView location={r.location} label="Customer location"/>{!r.technician&&<button className="btn" onClick={()=>redispatch(r._id)}>Retry auto-dispatch</button>}</article>)}</div>}<p><Link to="/admin/history">View full service history →</Link></p></section>}
function AdminHistory(){const{token}=useAuth(),[rows,R]=useState([]);useEffect(()=>{api("/admin/history",token).then(d=>R(d.requests))},[]);return <section><h1>All service history</h1><div className="tablewrap"><table><thead><tr><th>Created</th><th>Category</th><th>Customer</th><th>Technician</th><th>Status</th></tr></thead><tbody>{rows.map(r=><tr key={r._id}><td>{new Date(r.createdAt).toLocaleString()}</td><td>{r.category}</td><td>{r.customer?.name}</td><td>{r.technician?.name||"—"}</td><td><Status value={r.status}/></td></tr>)}</tbody></table></div></section>}
function Profile(){const{token,user,setUser}=useAuth(),[name,N]=useState(user.name),[phone,P]=useState(user.phone||""),[msg,M]=useState("");return <section className="narrow"><h1>My profile</h1><div className="panel"><Field label="Full name" value={name} onChange={N}/><Field label="Phone" value={phone} onChange={P}/><p className="muted">Email: {user.email} · Role: {user.role}</p><button className="btn" onClick={async()=>{const d=await api("/profile",token,{method:"PATCH",body:JSON.stringify({name,phone})});setUser(d.user);M("Profile updated successfully")}}>Save profile</button>{msg&&<p className="success">{msg}</p>}</div></section>}
function HomeRoute() {
  const { user, loading } = useAuth();

  if (loading) return <p className="center">Loading...</p>;

  if (user?.role === "technician") {
    return <Navigate to="/technician" replace />;
  }

  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return <Home />;
}
export default function App() {
  return (
    <AuthProvider>
      <Shell>
        <Routes>
          <Route path="/" element={<HomeRoute />} />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/request"
            element={
              <Guard roles={["customer"]}>
                <RequestPage />
              </Guard>
            }
          />

          <Route
            path="/history"
            element={
              <Guard roles={["customer"]}>
                <History />
              </Guard>
            }
          />

          <Route
            path="/technician"
            element={
              <Guard roles={["technician"]}>
                <Technician />
              </Guard>
            }
          />
          <Route
  path="/technician/availability"
  element={
    <Guard roles={["technician"]}>
      <Technician page="availability" />
    </Guard>
  }
/>

<Route
  path="/technician/services"
  element={
    <Guard roles={["technician"]}>
      <Technician page="services" />
    </Guard>
  }
/>

<Route
  path="/technician/jobs"
  element={
    <Guard roles={["technician"]}>
      <Technician page="jobs" />
    </Guard>
  }
/>

          <Route
            path="/admin"
            element={
              <Guard roles={["admin"]}>
                <Admin />
              </Guard>
            }
          />

          <Route
            path="/admin/history"
            element={
              <Guard roles={["admin"]}>
                <AdminHistory />
              </Guard>
            }
          />

          <Route
            path="/profile"
            element={
              <Guard>
                <Profile />
              </Guard>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </AuthProvider>
  );
}