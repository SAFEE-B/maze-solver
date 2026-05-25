import React, { useState, useRef, useCallback, useEffect } from 'react';
import './App.css';
import { dfs, bfs, ids } from './algorithms'; // Import algorithms

const ROOM_RADIUS = 20;
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

function App() {
    const [rooms, setRooms] = useState([]); // { id: number, x: number, y: number }[]
    const [adj, setAdj] = useState({}); // Adjacency list: { [roomId: number]: number[] }
    const [nextRoomId, setNextRoomId] = useState(1);
    const [mode, setMode] = useState('addRoom'); // 'addRoom', 'addDoor', 'setStart', 'setEnd'
    const [startRoom, setStartRoom] = useState(null);
    const [endRoom, setEndRoom] = useState(null);
    const [firstDoorRoom, setFirstDoorRoom] = useState(null); // Track first room clicked for adding a door
    const [paths, setPaths] = useState({ dfs: null, bfs: null, ids: null }); // Found paths
    const [notification, setNotification] = useState(''); // User feedback

    const svgRef = useRef(null);

    // --- Helper Functions ---

    const showNotification = (message, duration = 3000) => {
        setNotification(message);
        setTimeout(() => setNotification(''), duration);
    };

    const findRoomAt = (x, y) => {
        return rooms.find(room => {
            const distSq = (room.x - x) ** 2 + (room.y - y) ** 2;
            return distSq <= ROOM_RADIUS ** 2;
        });
    };

    const addRoom = (x, y) => {
        // Prevent placing rooms too close to edges or overlapping significantly (basic check)
        if (x < ROOM_RADIUS || x > CANVAS_WIDTH - ROOM_RADIUS || y < ROOM_RADIUS || y > CANVAS_HEIGHT - ROOM_RADIUS) {
            showNotification("Cannot place room near the edge.");
            return;
        }
        // Basic overlap check (could be more sophisticated)
        const tooClose = rooms.some(room => {
             const distSq = (room.x - x) ** 2 + (room.y - y) ** 2;
             return distSq < (ROOM_RADIUS * 2.5) ** 2; // Prevent centers being too close
        });
        if (tooClose) {
            showNotification("Cannot place room too close to another room.");
            return;
        }

        const newRoom = { id: nextRoomId, x, y };
        setRooms(prevRooms => [...prevRooms, newRoom]);
        setAdj(prevAdj => ({ ...prevAdj, [nextRoomId]: [] }));
        setNextRoomId(prevId => prevId + 1);
        clearPaths(); // Clear paths when structure changes
    };

    const addDoor = (room1Id, room2Id) => {
        if (room1Id === room2Id) return; // No self-loops

        setAdj(prevAdj => {
            const newAdj = { ...prevAdj };
            // Add edge if it doesn't exist
            if (!newAdj[room1Id]?.includes(room2Id)) {
                newAdj[room1Id] = [...(newAdj[room1Id] || []), room2Id];
            }
            if (!newAdj[room2Id]?.includes(room1Id)) {
                newAdj[room2Id] = [...(newAdj[room2Id] || []), room1Id];
            }
            return newAdj;
        });
        clearPaths(); // Clear paths when structure changes
    };

    // --- Event Handlers ---

    const handleCanvasClick = (event) => {
        if (!svgRef.current) return;

        const svgPoint = svgRef.current.createSVGPoint();
        svgPoint.x = event.clientX;
        svgPoint.y = event.clientY;

        const pointTransformed = svgPoint.matrixTransform(
            svgRef.current.getScreenCTM().inverse()
        );
        const { x, y } = pointTransformed;

        const clickedRoom = findRoomAt(x, y);

        switch (mode) {
            case 'addRoom':
                if (!clickedRoom) { // Only add if clicking empty space
                    addRoom(x, y);
                } else {
                     showNotification("Click empty space to add a room.");
                }
                break;
            case 'addDoor':
                if (clickedRoom) {
                    if (!firstDoorRoom) {
                        // Select first room for the door
                        setFirstDoorRoom(clickedRoom.id);
                        showNotification(`Selected Room ${clickedRoom.id}. Click another room to connect.`);
                    } else if (firstDoorRoom !== clickedRoom.id) {
                        // Select second room and add door
                        addDoor(firstDoorRoom, clickedRoom.id);
                        showNotification(`Added door between Room ${firstDoorRoom} and Room ${clickedRoom.id}.`);
                        setFirstDoorRoom(null); // Reset selection
                    } else {
                        // Clicked the same room again
                         showNotification(`Selected Room ${clickedRoom.id}. Click *another* room to connect.`);
                    }
                } else {
                     // Clicked empty space, cancel selection
                     if (firstDoorRoom) {
                         showNotification("Door creation cancelled.");
                         setFirstDoorRoom(null);
                     }
                }
                break;
            case 'setStart':
                if (clickedRoom) {
                    if (clickedRoom.id === endRoom) {
                         showNotification("Start and End points cannot be the same room.");
                    } else {
                         setStartRoom(clickedRoom.id);
                         showNotification(`Set Room ${clickedRoom.id} as Start.`);
                         clearPaths();
                    }
                } else {
                     showNotification("Click on a room to set it as the Start point.");
                }
                break;
            case 'setEnd':
                if (clickedRoom) {
                     if (clickedRoom.id === startRoom) {
                          showNotification("Start and End points cannot be the same room.");
                     } else {
                          setEndRoom(clickedRoom.id);
                          showNotification(`Set Room ${clickedRoom.id} as End.`);
                          clearPaths();
                     }
                } else {
                     showNotification("Click on a room to set it as the End point.");
                }
                break;
            default:
                break;
        }
    };

    // --- Algorithm Execution ---
    const runSearch = (algorithm) => {
        if (startRoom === null || endRoom === null) {
            showNotification("Please set both Start and End points before running search.");
            return;
        }
         // Make sure start/end rooms still exist (robustness)
         if (!adj[startRoom] || !adj[endRoom]) {
             showNotification("Start or End room no longer exists. Please reset.");
             // Optionally reset start/end here:
             // setStartRoom(null);
             // setEndRoom(null);
             return;
         }

        let path = null;
        let algoName = '';
        try {
            switch (algorithm) {
                case 'dfs':
                    path = dfs(adj, startRoom, endRoom);
                    algoName = 'DFS';
                    break;
                case 'bfs':
                    path = bfs(adj, startRoom, endRoom);
                    algoName = 'BFS';
                    break;
                case 'ids':
                    path = ids(adj, startRoom, endRoom);
                    algoName = 'IDS';
                    break;
                default:
                    return;
            }

            setPaths(prevPaths => ({ ...prevPaths, [algorithm]: path }));
            if (path) {
                 showNotification(`${algoName} found a path with ${path.length} steps.`);
            } else {
                 showNotification(`${algoName} could not find a path.`);
            }
        } catch (error) {
             console.error(`Error during ${algoName} execution:`, error);
             showNotification(`An error occurred during ${algoName}. Check console.`);
             setPaths(prevPaths => ({ ...prevPaths, [algorithm]: null })); // Clear path on error
        }
    };

    const clearPaths = () => {
        setPaths({ dfs: null, bfs: null, ids: null });
    };

    const clearAll = () => {
        setRooms([]);
        setAdj({});
        setNextRoomId(1);
        setStartRoom(null);
        setEndRoom(null);
        setFirstDoorRoom(null);
        setPaths({ dfs: null, bfs: null, ids: null });
        setMode('addRoom');
        showNotification("Maze cleared.");
    };

    // --- Rendering Helpers ---
    const getRoomById = useCallback((id) => rooms.find(r => r.id === id), [rooms]);

    const renderPaths = () => {
        const pathElements = [];
        const renderedSegments = new Set(); // Avoid drawing overlapping path segments

        const addPathSegments = (path, className) => {
            if (!path || path.length < 2) return;

            for (let i = 0; i < path.length - 1; i++) {
                const room1 = getRoomById(path[i]);
                const room2 = getRoomById(path[i + 1]);

                if (room1 && room2) {
                    // Create a unique key for the segment (order independent)
                    const key = [path[i], path[i+1]].sort().join('-');
                    if (!renderedSegments.has(key + className)) { // Unique per path type
                        pathElements.push(
                            <line
                                key={`${className}-${key}`}
                                x1={room1.x}
                                y1={room1.y}
                                x2={room2.x}
                                y2={room2.y}
                                className={`path-line ${className}`}
                            />
                        );
                         renderedSegments.add(key + className);
                    }
                }
            }
        };

        // Draw paths in specific order (e.g., IDS on top)
        addPathSegments(paths.dfs, 'path-dfs');
        addPathSegments(paths.bfs, 'path-bfs');
        addPathSegments(paths.ids, 'path-ids');


        return pathElements;
    };

      const getModeInfoText = () => {
        switch (mode) {
            case 'addRoom': return 'Click empty space to Add Room';
            case 'addDoor': return firstDoorRoom ? `Click Room to connect to ${firstDoorRoom} (or click empty space to cancel)` : 'Click first Room for Door';
            case 'setStart': return 'Click a Room to set as Start';
            case 'setEnd': return 'Click a Room to set as End';
            default: return '';
        }
    };

    // Effect to cancel door selection if mode changes
    useEffect(() => {
        setFirstDoorRoom(null);
    }, [mode]);

    return (
        <div className="App">
            <h1>React Maze Creator & Solver</h1>

            <div className="controls">
                <button onClick={() => setMode('addRoom')} className={mode === 'addRoom' ? 'active' : ''}>Add Room</button>
                <button onClick={() => setMode('addDoor')} className={mode === 'addDoor' ? 'active' : ''}>Add Door</button>
                <button onClick={() => setMode('setStart')} className={mode === 'setStart' ? 'active' : ''}>Set Start</button>
                <button onClick={() => setMode('setEnd')} className={mode === 'setEnd' ? 'active' : ''}>Set End</button>
                <span>|</span>
                <button onClick={() => runSearch('dfs')} disabled={!startRoom || !endRoom}>Run DFS</button>
                <button onClick={() => runSearch('bfs')} disabled={!startRoom || !endRoom}>Run BFS</button>
                <button onClick={() => runSearch('ids')} disabled={!startRoom || !endRoom}>Run IDS</button>
                <span>|</span>
                <button onClick={clearPaths}>Clear Paths</button>
                <button onClick={clearAll}>Clear All</button>
            </div>

             {notification && <div style={{ color: 'green', marginBottom: '10px' }}>{notification}</div>}

            <div className="maze-container" style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}>
                 <div className="info-text">{getModeInfoText()}</div>
                <svg
                    ref={svgRef}
                    width={CANVAS_WIDTH}
                    height={CANVAS_HEIGHT}
                    className="maze-canvas"
                    onClick={handleCanvasClick}
                >
                    {/* Doors (draw first so rooms/paths are on top) */}
                    {Object.entries(adj).flatMap(([roomId, neighbors]) => {
                        const room1 = getRoomById(parseInt(roomId, 10));
                        if (!room1) return [];
                        return neighbors.map(neighborId => {
                             // Avoid drawing duplicate lines (e.g., only draw if roomId < neighborId)
                            if (parseInt(roomId, 10) < neighborId) {
                                const room2 = getRoomById(neighborId);
                                if (!room2) return null;
                                return (
                                    <line
                                        key={`door-${roomId}-${neighborId}`}
                                        x1={room1.x}
                                        y1={room1.y}
                                        x2={room2.x}
                                        y2={room2.y}
                                        className="door"
                                    />
                                );
                            }
                            return null;
                        }).filter(Boolean); // Remove nulls
                    })}

                     {/* Paths (drawn between doors and rooms) */}
                    {renderPaths()}

                    {/* Rooms */}
                    {rooms.map(room => (
                        <React.Fragment key={`room-frag-${room.id}`}>
                            <circle
                                key={`room-${room.id}`}
                                cx={room.x}
                                cy={room.y}
                                r={ROOM_RADIUS}
                                className={`
                                    room
                                    ${room.id === startRoom ? 'start' : ''}
                                    ${room.id === endRoom ? 'end' : ''}
                                    ${room.id === firstDoorRoom ? 'selected-for-door' : ''}
                                `}
                                // onClick={(e) => handleRoomClick(e, room.id)} // Moved logic to handleCanvasClick
                            />
                             <text
                                key={`text-${room.id}`}
                                x={room.x}
                                y={room.y}
                                className="room-id-text"
                            >
                                {room.id}
                                {room.id === startRoom ? ' (S)' : ''}
                                {room.id === endRoom ? ' (E)' : ''}
                            </text>
                         </React.Fragment>
                    ))}


                </svg>
            </div>

            <div className="results">
                <h2>Search Results</h2>
                <div>
                    <span>DFS Path:</span>
                    <pre className={paths.dfs ? 'path-dfs' : 'no-path'}>
                        {paths.dfs ? paths.dfs.join(' -> ') : (paths.dfs === null ? 'Not run yet' : 'No path found')}
                    </pre>
                </div>
                <div>
                    <span>BFS Path:</span>
                     <pre className={paths.bfs ? 'path-bfs' : 'no-path'}>
                        {paths.bfs ? paths.bfs.join(' -> ') : (paths.bfs === null ? 'Not run yet' : 'No path found')}
                    </pre>
                </div>
                <div>
                    <span>IDS Path:</span>
                    <pre className={paths.ids ? 'path-ids' : 'no-path'}>
                        {paths.ids ? paths.ids.join(' -> ') : (paths.ids === null ? 'Not run yet' : 'No path found')}
                    </pre>
                </div>
            </div>
        </div>
    );
}

export default App;