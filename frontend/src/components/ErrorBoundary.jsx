import { Component } from "react";

// Catches a crash in any page and shows the error text, instead of a blank page
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-6 text-left">
          <h1 className="mb-2 text-lg font-bold text-red-700">The page crashed</h1>
          <p className="mb-3 text-sm">Send this message to the developer:</p>
          <pre className="whitespace-pre-wrap rounded bg-red-50 p-3 text-xs text-red-800">
            {String(this.state.error && this.state.error.message)}
          </pre>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded bg-green-700 px-4 py-2 text-white"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}