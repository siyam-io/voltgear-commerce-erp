"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Input, useToast } from "@/components/ui";
import { BrandLogo } from "@/components/shared/BrandLogo";

function LoginFormInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const { toast } = useToast();
  const redirect = sp.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid credentials");

      toast({ type: "success", title: `Welcome back, ${data.user.name}` });
      window.dispatchEvent(new Event("voltgear-auth-changed"));
      if (redirect) {
        router.push(redirect);
      } else if (data.user.isAdmin) {
        router.push("/admin");
      } else {
        router.push("/account");
      }
      router.refresh();
    } catch (err) {
      toast({
        type: "error",
        title: "Sign in failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-lg border border-border bg-surface p-6 shadow-xs space-y-5">
        <div className="space-y-3">
          <BrandLogo size="sm" />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-primary">Sign In</h1>
            <p className="mt-1 text-xs text-muted">
              Access your customer orders or the VoltGear Admin / POS Console.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" size="lg" loading={loading}>
            Sign In
          </Button>
        </form>

        <div className="border-t border-border pt-4 text-center text-xs text-muted">
          New customer?{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-14 text-xs text-muted">Loading...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
