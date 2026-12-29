"use client";

import { signIn } from "next-auth/react";

export default function StaffLoginPage() {
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#09110b",color:"#eef5e8",fontFamily:"Arial, sans-serif"}}>
    <section style={{width:"min(100%,440px)",padding:32,border:"1px solid #344b34",borderRadius:20,background:"#142118",textAlign:"center"}}>
      <div style={{fontSize:42}}>🌾</div>
      <p style={{fontSize:11,letterSpacing:2,color:"#badd9b",fontWeight:800}}>BRANDON’S FARMING COMMUNITY</p>
      <h1 style={{fontSize:28,margin:"12px 0"}}>Staff sign in</h1>
      <p style={{color:"#b8c6b3",lineHeight:1.6}}>Continue with Discord. Access is limited to approved staff roles in the community server.</p>
      <button onClick={() => signIn("discord", { callbackUrl: "/staff" })} style={{marginTop:18,width:"100%",padding:14,border:0,borderRadius:10,background:"#a3d36c",color:"#142014",fontWeight:800,cursor:"pointer"}}>Continue with Discord</button>
      <a href="/" style={{display:"inline-block",marginTop:20,color:"#badd9b",fontSize:13}}>Back to community website</a>
    </section>
  </main>;
}
