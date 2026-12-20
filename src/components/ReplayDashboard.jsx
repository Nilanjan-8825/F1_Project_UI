import RaceContextHeader from './RaceContextHeader';
import RaceReplay from './RaceReplay';
import WeatherWidget from './WeatherWidget';
import RaceControlFeed from './RaceControlFeed';
import TireDegradationChart from './TireDegradationChart';
import PitStopStrategy from './PitStopStrategy';
import SectorTimesTable from './SectorTimesTable';
import QualifyingTable from './QualifyingTable';

export default function ReplayDashboard({
  year,
  setYear,
  event,
  setEvent,
  session,
  setSession,
  schedule = [],
  onReplayLapChange,
  replaySeekRequest,
  defaultViewMode = '2d',
  coPilotOpen = false,
  onOpenCoPilot = null,
}) {
  return (
    <div className="space-y-5 animate-fade-in">
      <RaceContextHeader
        mode="replay"
        year={year}
        setYear={setYear}
        event={event}
        setEvent={setEvent}
        session={session}
        setSession={setSession}
        schedule={schedule}
        coPilotOpen={coPilotOpen}
        onOpenCoPilot={onOpenCoPilot}
      />

      {event ? (
        <div className="space-y-5">
          <RaceReplay
            year={year}
            event={event}
            session={session}
            onLapChange={onReplayLapChange}
            seekRequest={replaySeekRequest}
            initialViewMode={defaultViewMode}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <WeatherWidget year={year} event={event} session={session} />
            </div>
            <div className="lg:col-span-5">
              <RaceControlFeed year={year} event={event} session={session} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <TireDegradationChart year={year} event={event} session={session} />
            <PitStopStrategy year={year} event={event} session={session} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectorTimesTable year={year} event={event} session={session} />
            <QualifyingTable year={year} event={event} />
          </div>
        </div>
      ) : (
        <div className="h-64 flex items-center justify-center f1-panel text-slate-500 text-sm font-mono uppercase tracking-wider">
          Select a Grand Prix above to launch Live Replay
        </div>
      )}
    </div>
  );
}
