import { Component } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

// Catches render errors so the app can never end on a white screen.
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    try { console.error('Randomizer error:', error, info && info.componentStack); } catch (e) { /* ignore */ }
  }
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const msg = String((error && error.message) || error);
    return (
      <div className={'fatal' + (this.props.inline ? ' is-inline' : '')} role="alert">
        <div className="card fatal-card">
          <div className="empty-icon"><AlertTriangle size={28} aria-hidden="true" /></div>
          <h2>Something went wrong</h2>
          <p className="muted">Your lists and history are safe in this browser. Try again, or reload the app.</p>
          <div className="row">
            <button type="button" className="btn btn-secondary btn-md" onClick={() => this.setState({ error: null })}><span className="btn-content"><RotateCcw size={18} aria-hidden="true" />Try again</span></button>
            <button type="button" className="btn btn-primary btn-md" onClick={() => window.location.reload()}><span className="btn-content"><RefreshCw size={18} aria-hidden="true" />Reload</span></button>
          </div>
          <details><summary>Technical details</summary><pre>{msg}</pre></details>
        </div>
      </div>
    );
  }
}
