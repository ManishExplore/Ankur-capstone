"""Build the hosted sandbox and backend-ready versions from src/ankur.html.

Usage:  python build/build.py
Output: dist/sandbox/  (static demo, data stays in each visitor's browser)
        dist/backend/  (Supabase-ready web app; configure config.js)
"""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parent.parent
SRC = (ROOT / "src/ankur.html").read_text(encoding="utf-8")
ADAPTER = (ROOT / "build/backend-adapter.js").read_text(encoding="utf-8")
HEAD = (ROOT / "build/backend-head.html").read_text(encoding="utf-8")


def apply(html, pairs):
    for old, new in pairs:
        n = html.count(old)
        if n != 1:
            raise SystemExit(f"build: expected 1 match, found {n}: {old[:80]!r}")
        html = html.replace(old, new)
    return html


SANDBOX = [
    ("<script>\n", "<script>\nwindow.ANKUR_SANDBOX=true;\n"),
    ("\ncloudInit();\n", "\n/* Hosted sandbox build: data stays in each visitor's browser. */\n"),
    ("case'datamode':{", "case'sandboxinfo':alert('This is the Ankur demo sandbox.\\n\\nEverything you do stays in this browser only, with made-up data. Nobody else sees it.\\n\\nUse the guided tour (?) then Reset demo to start again.');return;\n case'datamode':{"),
    ("const KEY='ankur-demo-v6';", "const KEY='ankur-sandbox-v3';"),
    ("<title>Ankur — working prototype</title>", "<title>Ankur demo: discover every child’s natural strengths</title>\n<meta name=\"description\" content=\"Interactive demo of Ankur, a play-based discovery of children’s natural strengths for Indian schools. Sandbox with made-up data.\">\n<meta name=\"robots\" content=\"noindex\">\n<meta name=\"theme-color\" content=\"#2E7D4F\">"),
]

BACKEND = [
    ("<title>Ankur — working prototype</title>", "<title>Ankur</title>\n<meta name=\"robots\" content=\"noindex\">\n<meta name=\"theme-color\" content=\"#2E7D4F\">"),
    ("<script>\n", HEAD + "<script>\n"),
    ("const KEY='ankur-demo-v6';", "const KEY='ankur-school-v3';"),
    ("\nfunction render(){roles();", ADAPTER + "\nfunction render(){roles();"),
    ("\ncloudInit();\n", "\nbootBackend();\n"),
    (" if(PR.on)h=vPresenter();\n", " if(PR.on)h=vPresenter();\n else if(AUTH.real&&CL.status==='signin')h=vBackendLogin();\n else if(AUTH.real&&CL.status==='noaccess')h=vNoAccess();\n"),
    ("function signIn(k,quiet){if(st.user===k)return;", "function signIn(k,quiet){if(AUTH.real&&AUTH.userKey&&k!==AUTH.userKey){if(!quiet)toast('You are signed in as '+USERS[AUTH.userKey].role+'.');return}if(st.user===k)return;"),
    ("case'signout':log('Signed out');", "case'signout':if(AUTH.real){log('Signed out');save();AUTH.sb.auth.signOut();return}log('Signed out');"),
    ("case'datamode':{", "case'blsend':{const em=((document.getElementById('lemail')||{}).value||'').trim();if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(em)){AUTH.err='Enter a valid email address.';break}AUTH.err='';AUTH.busy=true;AUTH.email=em;AUTH.sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:false}}).then(({error})=>{AUTH.busy=false;if(error)AUTH.err=/not allowed|signups|not found/i.test(error.message||'')?'This email is not registered with the school. Ask the school admin to invite you.':'Could not send the link. Please try again.';else AUTH.sent=true;render()});break}\n case'blagain':AUTH.sent=false;AUTH.err='';break;\n case'sbx':{AUTH.real=false;if(CL.on)stopCloud('local');CL.db=null;CL.status='local';try{st=JSON.parse(localStorage.getItem(KEY))||fresh()}catch(e){st=fresh()}toast('Practice sandbox: changes stay in this browser.');break}\n case'datamode':{if(!CL.on&&AUTH.sb){AUTH.real=true;if(AUTH.session){afterLogin(AUTH.session)}else{CL.status='signin'}render();return}"),
    ("async function aiTagNote(v){if(st.school&&st.school.ai===false)return null;const sm=await claudeUse('sample');if(!sm)return null;", "async function aiTagNote(v){if(st.school&&st.school.ai===false)return null;v=redactNames(v);if(AUTH.sb){const d=await edgeAI({task:'tag',text:v,strengths:C.map(c=>({id:c.id,name:c.name}))});const ids=(d&&Array.isArray(d.ids)?d.ids:[]).map(String).filter(i=>CN[i]).slice(0,2);return ids.length?{ids,reason:String(d.reason||'').slice(0,180)}:null}const sm=await claudeUse('sample');if(!sm)return null;"),
    ("async function aiCheckExample(v,cid){if(st.school&&st.school.ai===false)return null;const sm=await claudeUse('sample');if(!sm)return null;", "async function aiCheckExample(v,cid){if(st.school&&st.school.ai===false)return null;v=redactNames(v);if(AUTH.sb){const d=await edgeAI({task:'check',text:v,strength:CN[cid].name});return d&&typeof d.specific==='boolean'?d:null}const sm=await claudeUse('sample');if(!sm)return null;"),
    ("st.cap.src='rules';st.cap.reason=null;if(window.claude&&window.claude.use){", "st.cap.src='rules';st.cap.reason=null;if((window.claude&&window.claude.use)||(AUTH.sb&&AUTH.session)){"),
    ("if(a==='pxsave'&&!st.pxAIok&&window.claude&&window.claude.use){", "if(a==='pxsave'&&!st.pxAIok&&((window.claude&&window.claude.use)||(AUTH.sb&&AUTH.session))){"),
]


def out(folder, html, extra):
    d = ROOT / "dist" / folder
    if d.exists():
        shutil.rmtree(d)
    d.mkdir(parents=True)
    (d / "index.html").write_text(html, encoding="utf-8")
    for src, name in extra:
        shutil.copy(ROOT / src, d / name)
    print("built", d.relative_to(ROOT))


out("sandbox", apply(SRC, SANDBOX), [("sandbox/_headers", "_headers"), ("sandbox/README.md", "README.md")])
out("backend", apply(SRC, BACKEND), [("backend/_headers", "_headers"), ("backend/config.example.js", "config.js")])
