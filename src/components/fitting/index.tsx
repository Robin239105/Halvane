"use client";
import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { DressFormProps } from "./dress-form-scene";
import { Stage } from "./stage";

export type { DressFormHandle, DressFormProps, View } from "./dress-form-scene";

const FormScene = dynamic(() => import("./dress-form-scene"), { ssr: false });
const Mirror = dynamic(() => import("./photo-mirror"), { ssr: false });

/** The dressed figure. Browser only; the wrapper keeps its size while the scene loads. */
export const DressForm = (p: DressFormProps) => <div className={p.className}><FormInner {...p} className="size-full" /></div>;
const FormInner = dynamic(async () => (p: DressFormProps) => <Stage className={p.className}><FormScene {...p} /></Stage>, { ssr: false });
export const PhotoMirror = dynamic(async () => (p: ComponentProps<typeof Mirror>) => <Stage className={p.className}><Mirror {...p} /></Stage>, { ssr: false });
