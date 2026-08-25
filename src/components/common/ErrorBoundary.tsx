import { Component } from "react";
import type { CSSProperties, ErrorInfo, ReactNode } from "react";

// A render error anywhere in the tree unmounts the whole route, which on a page
// that is mostly a full-screen canvas looks exactly like a blank screen. This
// boundary logs the error (with the component stack) and shows a readable
// fallback with a reload action instead.
type Props = { children: ReactNode };
type State = { error: Error | null };

class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled render error", error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div style={styles.wrapper}>
        <p style={styles.title}>Algo ha ido mal.</p>
        <p style={styles.detail}>{error.message}</p>
        <button
          type="button"
          style={styles.button}
          onClick={() => window.location.reload()}
        >
          Recargar
        </button>
      </div>
    );
  }
}

const styles: Record<string, CSSProperties> = {
  wrapper: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    padding: "24px",
    background: "#0b0b0b",
    color: "white",
    fontFamily: "Roboto Mono, monospace",
    textAlign: "center",
  },
  title: { margin: 0, fontWeight: 700 },
  detail: {
    margin: 0,
    fontSize: "0.8rem",
    color: "rgba(255,255,255,0.6)",
    maxWidth: "40ch",
    wordBreak: "break-word",
  },
  button: {
    padding: "10px 18px",
    borderRadius: "8px",
    border: "none",
    background: "white",
    color: "black",
    fontFamily: "Roboto Mono, monospace",
    fontWeight: 700,
    cursor: "pointer",
  },
};

export default ErrorBoundary;
