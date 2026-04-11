"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "../store/userStore";

export default function BasePage() {
    const router = useRouter();
    const isOnboarded = useUserStore(s => s.isOnboarded);
    
    useEffect(() => {
        if (isOnboarded) router.push("/dashboard");
        else router.push("/onboard");
    }, [isOnboarded, router]);

    return (
      <div className="min-h-screen flex items-center justify-center grid-bg">
        <div style={{ width: 80, height: 80, border: "4px solid rgba(184,255,87,.2)", borderTopColor: "#B8FF57", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
      </div>
    );
}
