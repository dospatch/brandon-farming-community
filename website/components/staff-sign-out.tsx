"use client";

import { signOut } from "next-auth/react";

export default function StaffSignOut() {
  return <button onClick={() => signOut({ callbackUrl: "/staff/login" })} style={{border:"1px solid #45683f",background:"#1b2b1d",color:"#d3efa9",padding:"9px 12px",borderRadius:9,cursor:"pointer",fontWeight:700}}>Sign out</button>;
}
