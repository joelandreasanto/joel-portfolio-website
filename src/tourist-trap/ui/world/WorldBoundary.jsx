/* ============================================================================
   TOURIST TRAP — 3D WORLD ERROR BOUNDARY
   Catches a 3D chunk that fails to download (offline, a new deploy) or a
   render error in the 3D shell, so the table falls back to the 2D board
   instead of taking the whole game screen down with it.
   ============================================================================ */

import { Component } from 'react';

export default class WorldBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('[tourist-trap] 3D world failed to load', error);
    this.props.onError?.('The 3D table couldn’t load. Check the connection and reload the page to try again.');
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
