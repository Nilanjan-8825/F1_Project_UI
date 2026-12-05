import os
import re

components_dir = r'c:\Users\Asus\Desktop\ML_Projects\F1_Project_UI\src\components'

# 1. Fix set(res) -> set(res || []) in widgets
files_to_fix = [
    'PitStopStrategy.jsx',
    'WeatherWidget.jsx',
    'SectorTimesTable.jsx',
    'QualifyingTable.jsx',
    'RaceControlFeed.jsx',
    'TireDegradationChart.jsx',
]

for file in files_to_fix:
    path = os.path.join(components_dir, file)
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    content = content.replace('setData(res)', 'setData(Array.isArray(res) ? res : [])')
    content = content.replace('setMessages(res)', 'setMessages(Array.isArray(res) ? res : [])')
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

# 2. Fix setPositions(initialPositions) in RaceReplay.jsx
path = os.path.join(components_dir, 'RaceReplay.jsx')
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()
content = content.replace('setPositions(initialPositions)', 'setPositions(Array.isArray(initialPositions) ? initialPositions : [])')
with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

# 3. TelemetryDashboard.jsx fixes
path = os.path.join(components_dir, 'TelemetryDashboard.jsx')
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix duplicates in schedule
schedule_fix = """      if (data && data.length > 0) {
        const uniqueEvents = []
        const seen = new Set()
        for (const evt of data) {
          const name = typeof evt === 'object' ? (evt.OfficialEventName || evt.Country) : evt
          if (!seen.has(name)) {
            seen.add(name)
            uniqueEvents.push(evt)
          }
        }
        setSchedule(uniqueEvents)
        const firstEvent = typeof uniqueEvents[0] === 'object' ? (uniqueEvents[0].OfficialEventName || uniqueEvents[0].Country) : uniqueEvents[0];
        setEvent(firstEvent)
      }"""

content = re.sub(r'      if \(data && data\.length > 0\) \{\s+setSchedule\(data\)\s+const firstEvent.*?setEvent\(firstEvent\)\s+\}', schedule_fix, content, flags=re.DOTALL)

# Fix loading race condition
telemetry_fix = """    let ignore = false
    async function loadTelemetry() {
      setLoading(true)
      const data = await api.getTelemetry(year, event, session, activeDrivers, lap)
      if (!ignore) {
        setTelemetry(data)
        setLoading(false)
      }
    }
    loadTelemetry()
    return () => { ignore = true }"""

content = re.sub(r'    async function loadTelemetry\(\) \{\s+setLoading\(true\)\s+const data = await api\.getTelemetry.*?setLoading\(false\)\s+\}\s+loadTelemetry\(\)', telemetry_fix, content, flags=re.DOTALL)

# Change loading condition to not hide chart when adding driver
content = content.replace('{loading ? (', '{loading && !telemetry ? (')

# Add missing driver indicator
missing_indicator = """          </div>
          
          {loading && activeDrivers.some(driver => !telemetry[driver]) && (
            <div className="flex items-center justify-center p-4 bg-f1-black/50 rounded-xl border border-f1-border text-f1-gray gap-2 animate-pulse">
              <Loader2 className="w-5 h-5 text-f1-red animate-spin" />
              <span>Loading data for {activeDrivers.filter(driver => !telemetry[driver]).join(', ')}...</span>
            </div>
          )}
        </div>
      ) : activeDrivers.length === 0 ? ("""

content = content.replace("""          </div>
        </div>
      ) : activeDrivers.length === 0 ? (""", missing_indicator)

# Make sure Loader2 is imported
if 'Loader2' not in content:
    content = content.replace("import { Activity, Gauge, Plus, X, ChevronDown } from 'lucide-react'", "import { Activity, Gauge, Plus, X, ChevronDown, Loader2 } from 'lucide-react'")

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Script finished successfully')
