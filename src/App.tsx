// about: The app's main screen, switching between lookup and the owner's area
import { useState } from "react";
import Home from "./Home";
import Manage from "./Manage";

export default function App() {
  const [managing, setManaging] = useState(false);
  return (
    <>
      <header className="top">
        <div>Sky &amp; Safety</div>
        {managing && <button onClick={() => setManaging(false)}>Back to lookup</button>}
      </header>
      <main className="page">{managing ? <Manage /> : <Home />}</main>
      {!managing && (
        <footer>
          <button className="plain" onClick={() => setManaging(true)}>Owner sign in</button>
        </footer>
      )}
    </>
  );
}
