export function OverviewView() {
  return (
    <>
      <header class="page-header">
        <div>
          <h2>Overview</h2>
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
    </>
  );
}
