import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertCircle, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props { children: ReactNode; name: string; onClose: () => void }
interface State { failed: boolean; attempt: number }

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, attempt: 0 };
  static getDerivedStateFromError(): Partial<State> { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error("GhostOS app failed:", this.props.name, error, info.componentStack); }
  render() {
    if (this.state.failed) return <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 bg-background p-6 text-center text-foreground">
      <span className="rounded-2xl bg-muted p-4"><AlertCircle className="size-7 text-muted-foreground" /></span>
      <h2 className="font-display text-xl">{this.props.name} hit a snag</h2>
      <p className="max-w-sm text-sm text-muted-foreground">The rest of your desktop is still here. Try again, or close this app and come back later.</p>
      <p className="max-w-sm text-xs text-muted-foreground">Retrying restarts this app. Unsaved changes in it may be lost.</p>
      <div className="flex flex-wrap justify-center gap-2"><Button onClick={() => this.setState(s => ({ failed: false, attempt: s.attempt + 1 }))}><RotateCcw />Try again</Button><Button variant="outline" onClick={this.props.onClose}><X />Close app</Button></div>
    </div>;
    return <div key={this.state.attempt} className="h-full">{this.props.children}</div>;
  }
}
