import { useEffect, useRef, useState } from "react";
import { ScanLine, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface BarcodeScannerInputProps {
  /** Called when a complete barcode has been entered (scanner Enter or manual submit). */
  onScan: (code: string) => void;
  placeholder?: string;
  /** Auto-focus the input on mount and re-focus after a scan. Default true. */
  autoFocus?: boolean;
  /** Show a success pulse for ~1s after a scan. Default true. */
  showFeedback?: boolean;
}

/**
 * USB / Bluetooth barcode scanner input.
 * Hardware scanners type the code as keystrokes ending with Enter.
 * Also supports manual typing + the "Scan" button.
 */
export function BarcodeScannerInput({
  onScan,
  placeholder = "Scan or type barcode / SKU…",
  autoFocus = true,
  showFeedback = true,
}: BarcodeScannerInputProps) {
  const [value, setValue] = useState("");
  const [pulse, setPulse] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastKeyTime = useRef<number>(0);
  const fastTyping = useRef<boolean>(false);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const submit = (raw: string) => {
    const code = raw.trim();
    if (!code) return;
    onScan(code);
    setValue("");
    if (showFeedback) {
      setPulse(true);
      setTimeout(() => setPulse(false), 900);
    }
    if (autoFocus) setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const now = Date.now();
    // <50ms between keys = scanner-speed input
    fastTyping.current = now - lastKeyTime.current < 50;
    lastKeyTime.current = now;
    if (e.key === "Enter") {
      e.preventDefault();
      submit(value);
    }
  };

  return (
    <div className="max-h-[60vh] space-y-1.5 overflow-y-auto pr-1 [scrollbar-gutter:stable]">
      <div className="relative flex gap-2">
        <div className="relative flex-1">
          <ScanLine
            className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors ${
              pulse ? "text-success" : "text-muted-foreground"
            }`}
          />
          <Input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={`pl-9 font-mono text-sm transition-colors ${
              pulse ? "border-success ring-1 ring-success/30" : ""
            }`}
            autoComplete="off"
            spellCheck={false}
          />
          {pulse && (
            <CheckCircle2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-success animate-fade-in" />
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => submit(value)}
          className="shrink-0"
        >
          Scan
        </Button>
      </div>
      {/*<p className="text-[10px] text-muted-foreground">
        Connect a USB / Bluetooth scanner and scan — the code auto-submits on Enter.
      </p>*/}
    </div>
  );
}
