import { useState } from 'preact/hooks';
import './app.css';

export function AppDemo() {
  const [count, setCount] = useState(0);

  return (
    <>
      <section id="center">
        <div>
          <h1>Taproot</h1>
          <p>
            Edit <code>src/app.tsx</code> and save to test <code>HMR</code>
          </p>
        </div>
        <button type="button" class="counter" onClick={() => setCount((count) => count + 1)}>
          Count is {count}
        </button>
      </section>
    </>
  );
}

export function App() {
  const thisYear = new Date().getFullYear();

  return (
    <div class="app-shell" data-theme="dark">
      <aside class="sidebar">
        <h1>Taproot</h1>

        <nav aria-label="main navigation">
          <ul class="menu">
            <li>
              <button type="button" aria-current="page">
                Net Worth
              </button>
            </li>
            <li>
              <button type="button">Assets</button>
            </li>
            <li>
              <button type="button">Settings</button>
            </li>
          </ul>
        </nav>
      </aside>

      <main class="main-content">
        <header class="page-header">
          <div>
            <h2>Net Worth</h2>
            <p>Your wealth at a glance</p>
          </div>

          <button class="btn btn-primary" type="button" disabled>
            + Add asset
          </button>
        </header>

        <section class="card bg-base-200 border border-base-300">
          <div class="card-body">
            <p class="text-base-content/65">Total net worth</p>
            <p class="net-worth-value font-bold">
              10,000,000,000,000 <span class="text-xl text-base-content/65">USD</span>
            </p>
          </div>
        </section>
      </main>

      <footer class="page-footer">
        <p>&copy; {thisYear} Taproot. All rights reserved.</p>
        <p class="app-version">version 2026.12</p>
      </footer>
    </div>
  );
}
