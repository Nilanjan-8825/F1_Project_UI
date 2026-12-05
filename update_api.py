import sys
import re

file_path = r'c:\Users\Asus\Desktop\ML_Projects\F1_project\api.py'
try:
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    replacement = '''@app.get("/api/telemetry")
async def get_telemetry(year: int = 2024, event: str = "Monaco", session: str = "R", drivers: str = None, lap: str = None):
    """
    Returns raw telemetry (throttle, lap times, speed) for charting on the dashboard.
    """
    try:
        sess = fastf1.get_session(year, event, session)
        sess.load(laps=True, telemetry=True, weather=False, messages=False)
        
        telemetry_data = {}
        driver_list = drivers.split(',') if drivers else sess.results.head(2)['Abbreviation'].tolist()
        
        for driver in driver_list:
            if driver not in sess.results['Abbreviation'].values:
                continue
                
            driver_laps = sess.laps.pick_driver(driver)
            if len(driver_laps) == 0:
                continue
            
            if lap and lap.isdigit():
                selected_lap = driver_laps[driver_laps['LapNumber'] == int(lap)]
                if len(selected_lap) == 0:
                    continue
                selected_lap = selected_lap.iloc[0]
            else:
                selected_lap = driver_laps.pick_fastest()
                
            if not pd.isnull(selected_lap.get('LapTime', pd.NaT)):
                tel = selected_lap.get_telemetry()
                # Downsample to reduce payload size
                tel = tel.iloc[::10, :]
                telemetry_data[driver] = {
                    "distance": tel['Distance'].tolist(),
                    "throttle": tel['Throttle'].tolist(),
                    "speed": tel['Speed'].tolist()
                }
                
        return telemetry_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/drivers")
async def get_drivers(year: int = 2024, event: str = "Monaco", session: str = "R"):
    try:
        sess = fastf1.get_session(year, event, session)
        sess.load(laps=False, telemetry=False, weather=False, messages=False)
        results = sess.results
        drivers = []
        for _, row in results.iterrows():
            drivers.append({
                "abbreviation": row["Abbreviation"],
                "full_name": row["FullName"]
            })
        return drivers
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/laps")
async def get_laps(year: int = 2024, event: str = "Monaco", session: str = "R"):
    try:
        sess = fastf1.get_session(year, event, session)
        sess.load(laps=True, telemetry=False, weather=False, messages=False)
        total_laps = int(sess.laps['LapNumber'].max()) if not sess.laps.empty else 0
        return {"total_laps": total_laps}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
'''

    pattern = r'@app\.get\("/api/telemetry"\).*?(?=@app\.post\("/api/chat"\))'
    new_content = re.sub(pattern, replacement + '\n', content, flags=re.DOTALL)

    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(new_content)

    print('Updated api.py successfully.')
except Exception as e:
    print(f"Error: {e}")
