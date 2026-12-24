import { useTrafficSim } from '../hooks/useTrafficSim';

const NODE =
  'relative border-[3px] border-stroke-obsidian rounded-lg font-bold text-center text-stroke-obsidian';

const SERVER_STYLE = {
  on: 'bg-surface-lime cursor-pointer hover:-translate-y-0.5',
  off: 'bg-[#ff8fc0] cursor-pointer hover:-translate-y-0.5',
  starting: 'bg-surface-cyan',
  standby: 'bg-[#aab2c4]',
};

function statusText({ status, seconds }) {
  if (status === 'on') return 'On';
  if (status === 'off') return `Off, ${seconds}s`;
  if (status === 'starting') return 'Starting';
  return 'Spare';
}

function serverLabel({ name, status }) {
  if (status === 'on') return `Switch off server ${name}`;
  if (status === 'off') return `Restart server ${name} now`;
  return `Server ${name}, spare`;
}

export default function BreakIt() {
  const { stageRef, canvasRef, view, toggleServer, startRush } =
    useTrafficSim();
  const stats = [
    ['Orders saved', view.saved],
    ['Moved to another server', view.rerouted],
    ['Waiting', view.waiting],
    ['Orders lost', view.lost],
  ];

  return (
    <section className="w-full flex flex-col scroll-mt-28" id="break-it">
      <div className="inline-flex items-center gap-2 bg-pure-white border-[3px] border-b-0 border-stroke-obsidian px-4 py-2 rounded-t-xl self-start z-10 -mb-[3px] shadow-[4px_0px_0px_#0B0F19]">
        <span
          aria-hidden="true"
          className="material-symbols-outlined text-stroke-obsidian text-[22px]"
        >
          bolt
        </span>
        <h2 className="font-headline-sm text-lg sm:text-headline-sm text-stroke-obsidian uppercase font-extrabold">
          Try to break it
        </h2>
      </div>
      <div className="w-full bg-pure-white border-[3px] sm:border-[4px] border-stroke-obsidian rounded-b-xl rounded-tr-xl p-4 sm:p-8 shadow-[6px_6px_0px_#0B0F19] sm:shadow-[8px_8px_0px_#0B0F19]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <p className="max-w-2xl text-base sm:text-lg text-stroke-obsidian">
            Every dot is a customer placing an order. Tap a server to switch it
            off, or send a festival rush, and see if you can make the system
            lose one.
          </p>
          <button
            type="button"
            onClick={startRush}
            disabled={view.rush}
            className="shrink-0 min-h-12 bg-surface-violet-dark text-pure-white border-[3px] border-stroke-obsidian px-6 rounded-lg font-bold shadow-[4px_4px_0px_#0B0F19] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all cursor-pointer disabled:cursor-default disabled:bg-[#4b5163]"
          >
            {view.rush ? 'Rush is on' : 'Send a festival rush'}
          </button>
        </div>

        <div
          ref={stageRef}
          className="relative bg-stroke-obsidian rounded-xl px-3 py-5 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-12 md:gap-6"
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full"
          />
          <div
            data-node="customers"
            className={`${NODE} bg-pure-white px-4 py-3`}
          >
            Customers
          </div>
          <div
            data-node="controller"
            className={`${NODE} bg-pure-white px-4 py-3`}
          >
            Traffic control
            <span className="block text-sm font-medium">
              {view.waiting} waiting
            </span>
          </div>
          <div className="w-full md:w-40 grid grid-cols-4 md:grid-cols-1 gap-2 md:gap-4">
            {view.servers.map((server, index) => (
              <button
                key={server.name}
                type="button"
                data-node={server.name}
                onClick={() => toggleServer(index)}
                disabled={
                  server.status === 'standby' || server.status === 'starting'
                }
                aria-label={serverLabel(server)}
                className={`${NODE} ${SERVER_STYLE[server.status]} min-h-20 md:min-h-0 px-1 py-2 transition-transform`}
              >
                <span className="block leading-tight">
                  <span className="hidden md:inline">Server </span>
                  {server.name}
                </span>
                <span className="block text-[13px] leading-tight font-medium tabular-nums">
                  {statusText(server)}
                </span>
                <span
                  aria-hidden="true"
                  className="block mx-1.5 mt-1.5 h-1.5 rounded-full bg-[#0b0f1933] overflow-hidden"
                >
                  <span
                    className="block h-full bg-stroke-obsidian origin-left transition-transform duration-200"
                    style={{ transform: `scaleX(${server.load})` }}
                  />
                </span>
              </button>
            ))}
          </div>
          <div
            data-node="orders"
            className={`${NODE} bg-surface-cyan px-4 py-3`}
          >
            Orders saved
            <span className="block text-xl tabular-nums">{view.saved}</span>
          </div>
        </div>

        <p
          role="status"
          className="mt-5 min-h-14 sm:min-h-7 text-base sm:text-lg font-bold text-stroke-obsidian"
        >
          {view.message}
        </p>
        <dl className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 border-t-[2px] border-stroke-obsidian pt-4">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-on-surface-variant">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums text-stroke-obsidian">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-on-surface-variant">
          This is a simulation running in your browser. It shows how I plan
          systems so that one failure does not stop the business.
        </p>
      </div>
    </section>
  );
}
