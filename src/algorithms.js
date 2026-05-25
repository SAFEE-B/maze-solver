// Helper function to reconstruct the path from the parent map
function reconstructPath(parent, start, end) {
    const path = [];
    let current = end;
    while (current !== null && current !== undefined) {
        path.push(current);
        if (current === start) break; // Found start
        current = parent[current];
    }
     // If start wasn't reached (current became null/undefined before hitting start)
    if (path[path.length - 1] !== start) {
        return null; // No path found
    }
    return path.reverse();
}

// --- Depth-First Search (DFS) ---
export function dfs(adj, start, end) {
    if (start === null || end === null || !adj[start] || !adj[end]) return null;

    const stack = [start];
    const visited = new Set();
    const parent = { [start]: null }; // To reconstruct path

    while (stack.length > 0) {
        const current = stack.pop();

        if (current === end) {
            return reconstructPath(parent, start, end);
        }

        if (!visited.has(current)) {
            visited.add(current);

            // Add neighbors to the stack (check if they exist in adj)
            const neighbors = adj[current] || [];
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    parent[neighbor] = current; // Record parent before pushing
                    stack.push(neighbor);
                }
            }
        }
    }

    return null; // No path found
}


// --- Breadth-First Search (BFS) ---
export function bfs(adj, start, end) {
     if (start === null || end === null || !adj[start] || !adj[end]) return null;

    const queue = [start];
    const visited = new Set([start]); // Mark visited when adding to queue
    const parent = { [start]: null };

    while (queue.length > 0) {
        const current = queue.shift(); // Dequeue

        if (current === end) {
            return reconstructPath(parent, start, end);
        }

        // Add unvisited neighbors to the queue
        const neighbors = adj[current] || [];
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor)) {
                visited.add(neighbor);
                parent[neighbor] = current;
                queue.push(neighbor);
            }
        }
    }

    return null; // No path found
}

// --- Iterative Deepening Search (IDS) ---

// Depth-Limited Search (Helper for IDS)
function dls(adj, current, end, limit, visited, parent) {
    if (current === end) {
        return true; // Target found
    }
    if (limit <= 0) {
        return false; // Depth limit reached
    }

    visited.add(current);

    const neighbors = adj[current] || [];
    for (const neighbor of neighbors) {
        // Check if neighbor exists and hasn't been visited *in the current path*
        // For IDS, we reset visited per depth level, so simple !visited check is ok here
        // But technically, for graph search DLS, we should allow revisiting via longer paths if needed.
        // However, for simple path finding, avoiding cycles is usually desired.
        // Let's stick to the simpler cycle avoidance for this implementation.
         if (!visited.has(neighbor)) {
            parent[neighbor] = current;
            if (dls(adj, neighbor, end, limit - 1, visited, parent)) {
                return true; // Target found down this branch
            }
            // Backtrack: If target not found via neighbor, remove parent link?
            // No, keep parent map for final path reconstruction. Visited handles exploration depth.
        }
    }
    // Although we added 'current' to visited, we need to allow other paths to reach it
    // in deeper iterations of IDS. So, we don't permanently mark it visited across DLS calls.
    // The 'visited' set here is primarily for cycle detection *within* a single DLS call.

    return false; // Target not found within limit from this node
}


export function ids(adj, start, end) {
    if (start === null || end === null || !adj[start] || !adj[end]) return null;

    for (let depth = 0; ; depth++) {
        const visited = new Set(); // Reset visited for each depth limit
        const parent = { [start]: null }; // Reset parent map

        // console.log(`IDS: Trying depth ${depth}`);
        if (dls(adj, start, end, depth, visited, parent)) {
            // Target found at this depth, reconstruct path
            // console.log(`IDS: Found at depth ${depth}, reconstructing... Parent:`, parent);
            const path = reconstructPath(parent, start, end);
             // console.log("IDS Path:", path);
            // Check if DLS truly reached the end and path is valid
            if (path && path[path.length - 1] === end) {
                 return path;
            }
             // If dls returned true but path reconstruction failed (shouldn't happen with correct logic)
             // or if the graph is *very* large and depth keeps increasing indefinitely (add a max depth maybe)
             // For now, assume reconstruction works if dls returns true.

        }

        // Optimization: If DLS visited no *new* nodes compared to the previous depth,
        // and didn't find the target, then the target is unreachable.
        // This requires tracking visited nodes across iterations, adding complexity.
        // For simplicity, we'll just increase depth. Add a max depth to prevent infinite loops in disconnected graphs.
        const maxDepth = Object.keys(adj).length; // A reasonable upper bound
        if (depth > maxDepth * 2) { // Safety break
             console.warn("IDS reached max depth limit without finding the end.");
             break;
        }

        // If the start node has no neighbors and wasn't the end node, stop early
         if (depth === 0 && (!adj[start] || adj[start].length === 0) && start !== end) {
             break;
         }
    }

    return null; // No path found within reasonable depth
}