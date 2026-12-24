"use client";
import { Button } from "@/components/ui";
import { Printer } from "lucide-react";

export const PrintButton = () => <Button onClick={() => window.print()}><Printer size={17} aria-hidden />Print</Button>;
