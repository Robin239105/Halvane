"use client";
import { Component, type ReactNode } from "react";

/** Asked once per mount, not once per visit: a browser can run out of contexts later on. */
function webgl() {
  try { const gl = document.createElement("canvas").getContext("webgl2"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; }
}
const Sorry = ({ className }: { className?: string }) => (
  <div className={className} role="status"><div className="grid h-full place-items-center p-8 text-center"><p className="max-w-[32ch]">Your browser could not start the 3D fitting room. Every piece still has photos and full size advice.</p></div></div>
);

/** Shows a plain message instead of a blank box when WebGL is missing or a scene fails. */
export class Stage extends Component<{ className?: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: !webgl() };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Sorry className={this.props.className} /> : this.props.children; }
}
