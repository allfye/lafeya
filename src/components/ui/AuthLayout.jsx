import React from "react";

export default function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4 sm:px-6 py-8">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl terracotta-gradient soft-shadow mb-4">
                        <Icon className="w-7 h-7 text-white" aria-hidden="true" />
                    </div>
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
                    {subtitle && <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>}
                </div>
                <div className="bg-card rounded-3xl soft-shadow border border-border/40 p-6 sm:p-8">
                    {children}
                </div>
                {footer && (
                    <p className="text-center text-sm text-muted-foreground mt-6">{footer}</p>
                )}
            </div>
        </div>
    );
}
