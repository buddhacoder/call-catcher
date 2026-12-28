// ─────────────────────────────────────────────────────────────────────────────
// CallCatcher by Denairo — Hover Reveal Card component
// ─────────────────────────────────────────────────────────────────────────────

"use client";

import { useState, useRef } from "react";
import { cn } from "@/lib/utils";

interface HoverRevealCardProps {
  children: React.ReactNode;
  revealContent: React.ReactNode;
  className?: string;
  revealClassName?: string;
}

export function HoverRevealCard({
  children,
  revealContent,
  className,
  revealClassName,
}: HoverRevealCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={cardRef}
      className={cn("relative group perspective-1000", className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Front Content */}
      <div
        className={cn(
          "relative glass-card glow-border rounded-xl border-0",
          "transition-all duration-500 ease-out",
          "transform preserve-3d",
          isHovered && "cyan-shadow"
        )}
        style={{
          transformStyle: "preserve-3d",
        }}
      >
        <div
          className="p-6"
          style={{ transform: "translateZ(20px)" }}
        >
          {children}
        </div>
      </div>

      {/* Revealed Content */}
      <div
        className={cn(
          "absolute inset-0 glass-card glow-border rounded-xl border-0 overflow-hidden",
          "transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
          isHovered
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-2",
          revealClassName
        )}
        style={{
          transformStyle: "preserve-3d",
          transform: "translateZ(30px)",
        }}
      >
        <div className="p-6 h-full flex flex-col">
          {revealContent}
        </div>
      </div>
    </div>
  );
}

// ─── Stats Variant ───────────────────────────────────────────────────────────

interface HoverStatsCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: React.ReactNode;
  iconColor?: string;
  stats?: Array<{ label: string; value: string | number; trend?: "up" | "down" | "neutral" }>;
  actions?: React.ReactNode;
  className?: string;
}

export function HoverStatsCard({
  title,
  value,
  subtitle,
  icon,
  iconColor = "bg-blue-500",
  stats,
  actions,
  className,
}: HoverStatsCardProps) {
  return (
    <HoverRevealCard
      className={cn("min-h-[140px]", className)}
      revealContent={
        <div className="flex flex-col h-full justify-between">
          {stats && stats.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-cyan-400 uppercase tracking-wide">
                Detailed Stats
              </p>
              <div className="grid grid-cols-2 gap-2">
                {stats.map((stat, idx) => (
                  <div key={idx} className="bg-black/40 border border-zinc-800/50 rounded-lg p-2">
                    <p className="text-xs text-zinc-400">{stat.label}</p>
                    <p className={cn(
                      "text-lg font-bold drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]",
                      stat.trend === "up" && "text-cyan-400",
                      stat.trend === "down" && "text-red-400",
                      stat.trend === "neutral" && "text-white"
                    )}>
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {actions && <div className="mt-4 pt-4 border-t border-zinc-800/50">{actions}</div>}
        </div>
      }
    >
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-medium text-zinc-400">{title}</p>
        <div className={cn("p-2 rounded-lg", iconColor)}>
          {icon}
        </div>
      </div>
      <p className="text-3xl font-bold text-white tracking-tight">{value}</p>
      {subtitle && <p className="text-xs text-zinc-500 mt-1">{subtitle}</p>}
    </HoverRevealCard>
  );
}

// ─── Conversation Variant ───────────────────────────────────────────────────

interface HoverConversationCardProps {
  name: string;
  phoneNumber: string;
  lastMessage?: string;
  state: string;
  needsHuman?: boolean;
  lastMessageAt?: string;
  details?: Array<{ label: string; value: string }>;
  className?: string;
}

export function HoverConversationCard({
  name,
  phoneNumber,
  lastMessage,
  state,
  needsHuman,
  lastMessageAt,
  details,
  className,
}: HoverConversationCardProps) {
  const initials = name.charAt(0).toUpperCase();

  const stateColors: Record<string, string> = {
    initial: "bg-slate-100 text-slate-600",
    gathering_info: "bg-yellow-100 text-yellow-700",
    booking: "bg-blue-100 text-blue-700",
    confirmed: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
  };

  return (
    <HoverRevealCard
      className={cn("min-h-[100px]", className)}
      revealContent={
        <div className="flex flex-col h-full">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">
            Contact Details
          </p>
          <div className="space-y-2 flex-1">
            <div className="bg-white/70 backdrop-blur-sm rounded-lg p-3">
              <p className="text-xs text-slate-500">Phone Number</p>
              <p className="text-sm font-semibold text-slate-800">{phoneNumber}</p>
            </div>
            {details?.map((detail, idx) => (
              <div key={idx} className="bg-white/70 backdrop-blur-sm rounded-lg p-3">
                <p className="text-xs text-slate-500">{detail.label}</p>
                <p className="text-sm font-semibold text-slate-800">{detail.value}</p>
              </div>
            ))}
          </div>
          {needsHuman && (
            <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs font-medium text-red-700">Requires Human Attention</span>
            </div>
          )}
        </div>
      }
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-300 flex items-center justify-center shrink-0">
          <span className="text-sm font-bold text-slate-600">{initials}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-slate-900 truncate">{name}</p>
            {needsHuman && (
              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
            )}
          </div>
          <p className="text-xs text-slate-400 truncate">{lastMessage || "No messages yet"}</p>
        </div>
        <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium shrink-0", stateColors[state] || stateColors.initial)}>
          {state.replace(/_/g, " ")}
        </span>
      </div>
    </HoverRevealCard>
  );
}

// ─── Glass Morphism Variant ──────────────────────────────────────────────────

interface GlassRevealCardProps {
  children: React.ReactNode;
  revealContent: React.ReactNode;
  gradient?: string;
  className?: string;
}

export function GlassRevealCard({
  children,
  revealContent,
  gradient = "from-slate-500/20 via-slate-600/20 to-slate-700/20",
  className,
}: GlassRevealCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className={cn("relative rounded-2xl overflow-hidden", className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background gradient */}
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500",
          gradient,
          isHovered && "opacity-100"
        )}
      />

      {/* Glass effect */}
      <div className="relative backdrop-blur-sm bg-white/80 rounded-2xl border border-white/20 shadow-lg transition-all duration-500">
        {/* Front */}
        <div className={cn(
          "p-6 transition-all duration-500",
          isHovered && "opacity-0 transform -translate-y-2"
        )}>
          {children}
        </div>

        {/* Reveal */}
        <div className={cn(
          "absolute inset-0 p-6 transition-all duration-500",
          isHovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        )}>
          {revealContent}
        </div>
      </div>
    </div>
  );
}

// ─── Animated Gradient Border Variant ────────────────────────────────────────

interface AnimatedBorderCardProps {
  children: React.ReactNode;
  revealContent: React.ReactNode;
  accentColor?: string;
  className?: string;
}

export function AnimatedBorderCard({
  children,
  revealContent,
  accentColor = "blue",
  className,
}: AnimatedBorderCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const accentColors: Record<string, string> = {
    blue: "from-blue-500 via-cyan-500 to-blue-500",
    green: "from-green-500 via-emerald-500 to-green-500",
    purple: "from-purple-500 via-pink-500 to-purple-500",
    orange: "from-orange-500 via-red-500 to-orange-500",
  };

  const borderColors: Record<string, string> = {
    blue: "border-blue-500",
    green: "border-green-500",
    purple: "border-purple-500",
    orange: "border-orange-500",
  };

  return (
    <div
      className={cn("relative rounded-xl", className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Animated gradient border */}
      <div
        className={cn(
          "absolute inset-0 rounded-xl bg-gradient-to-r animate-spin-slow opacity-0 transition-opacity duration-500",
          accentColors[accentColor],
          isHovered && "opacity-100"
        )}
        style={{
          backgroundSize: "200% 200%",
          animation: isHovered ? "gradient 2s linear infinite" : "none",
        }}
      />

      {/* Inner card */}
      <div className={cn(
        "relative bg-white rounded-xl m-0.5 transition-all duration-500",
        borderColors[accentColor],
        isHovered && "shadow-lg"
      )}>
        {/* Front */}
        <div className={cn(
          "p-6 transition-all duration-500",
          isHovered && "opacity-0"
        )}>
          {children}
        </div>

        {/* Reveal */}
        <div className={cn(
          "absolute inset-0 p-6 transition-all duration-500",
          isHovered ? "opacity-100" : "opacity-0"
        )}>
          {revealContent}
        </div>
      </div>
    </div>
  );
}

// ─── Flip Card Variant ───────────────────────────────────────────────────────

interface FlipCardProps {
  front: React.ReactNode;
  back: React.ReactNode;
  className?: string;
}

export function FlipCard({ front, back, className }: FlipCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div
      className={cn("relative perspective-1000 cursor-pointer", className)}
      onClick={() => setIsFlipped(!isFlipped)}
      onMouseEnter={() => setIsFlipped(true)}
      onMouseLeave={() => setIsFlipped(false)}
    >
      <div
        className={cn(
          "relative w-full h-full transition-transform duration-700 transform-style-3d",
          isFlipped && "rotate-y-180"
        )}
        style={{
          transformStyle: "preserve-3d",
        }}
      >
        {/* Front */}
        <div
          className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 backface-hidden"
          style={{ backfaceVisibility: "hidden" }}
        >
          {front}
        </div>

        {/* Back */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl border border-slate-200 shadow-sm p-6 backface-hidden"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
        >
          {back}
        </div>
      </div>
    </div>
  );
}
