// utility helpers
function createMatrixInput(id, rows, cols, label) {
    const wrapper = document.createElement('div');
    wrapper.className = 'matrix-wrapper';
    const heading = document.createElement('h3');
    heading.textContent = label;
    wrapper.appendChild(heading);

    const table = document.createElement('table');
    table.id = id;
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    headRow.appendChild(document.createElement('th')); // corner
    for (let j = 0; j < cols; j++) {
        const th = document.createElement('th');
        th.textContent = `R${j}`;
        headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (let i = 0; i < rows; i++) {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.textContent = `P${i}`;
        tr.appendChild(th);
        for (let j = 0; j < cols; j++) {
            const td = document.createElement('td');
            const input = document.createElement('input');
            input.type = 'number';
            input.min = '0';
            input.value = '0';
            input.className = 'cell-input';
            td.appendChild(input);
            tr.appendChild(td);
        }
        tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrapper.appendChild(table);
    return wrapper;
}

function getMatrixValues(id) {
    const table = document.getElementById(id);
    const rows = table.tBodies[0].rows;
    const data = [];
    for (let i = 0; i < rows.length; i++) {
        const cells = rows[i].querySelectorAll('input');
        const row = [];
        cells.forEach(inp => row.push(parseInt(inp.value) || 0));
        data.push(row);
    }
    return data;
}

function getResourceValues(id) {
    const row = document.getElementById(id).querySelectorAll('input');
    const data = [];
    row.forEach(inp => data.push(parseInt(inp.value) || 0));
    return data;
}

function displayMatrix(containerId, matrix, label) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'matrix-wrapper';
    const heading = document.createElement('h3');
    heading.textContent = label;
    wrapper.appendChild(heading);
    const table = document.createElement('table');

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    headRow.appendChild(document.createElement('th'));
    if (matrix.length > 0) {
        for (let j = 0; j < matrix[0].length; j++) {
            const th = document.createElement('th');
            th.textContent = `R${j}`;
            headRow.appendChild(th);
        }
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (let i = 0; i < matrix.length; i++) {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.textContent = `P${i}`;
        tr.appendChild(th);
        for (let j = 0; j < matrix[i].length; j++) {
            const td = document.createElement('td');
            td.textContent = matrix[i][j];
            tr.appendChild(td);
        }
        tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrapper.appendChild(table);
    container.appendChild(wrapper);
}

function displayVector(containerId, vector, label) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'matrix-wrapper';
    const heading = document.createElement('h3');
    heading.textContent = label;
    wrapper.appendChild(heading);
    const table = document.createElement('table');
    const tr = document.createElement('tr');
    vector.forEach(v => {
        const td = document.createElement('td');
        td.textContent = v;
        tr.appendChild(td);
    });
    table.appendChild(tr);
    wrapper.appendChild(table);
    container.appendChild(wrapper);
}

function generateTables() {
    const pCount = parseInt(document.getElementById('processCount').value);
    const rCount = parseInt(document.getElementById('resourceCount').value);
    if (isNaN(pCount) || isNaN(rCount) || pCount < 1 || rCount < 1) {
        alert('Process and resource counts must be positive integers.');
        return;
    }
    const tablesDiv = document.getElementById('tables');
    tablesDiv.innerHTML = '';

    // total resources
    const totalWrapper = document.createElement('div');
    totalWrapper.className = 'matrix-wrapper';
    const heading = document.createElement('h3');
    heading.textContent = 'Total Resources (Available initially)';
    totalWrapper.appendChild(heading);
    const table = document.createElement('table');
    const tr = document.createElement('tr');
    for (let j = 0; j < rCount; j++) {
        const td = document.createElement('td');
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '0';
        inp.value = '0';
        inp.className = 'cell-input';
        td.appendChild(inp);
        tr.appendChild(td);
    }
    table.appendChild(tr);
    totalWrapper.appendChild(table);
    totalWrapper.id = 'totalResources';
    tablesDiv.appendChild(totalWrapper);

    tablesDiv.appendChild(createMatrixInput('allocTable', pCount, rCount, 'Allocation Matrix'));
    tablesDiv.appendChild(createMatrixInput('maxTable', pCount, rCount, 'Maximum Demand Matrix'));

    document.getElementById('calcNeedBtn').disabled = false;
    document.getElementById('safeSeqBtn').disabled = true;
}

let currentState = null; // store matrices for later use

function calculateNeed() {
    const allocation = getMatrixValues('allocTable');
    const maximum = getMatrixValues('maxTable');
    const rows = allocation.length;
    const cols = allocation[0].length;
    const need = [];
    for (let i = 0; i < rows; i++) {
        const row = [];
        for (let j = 0; j < cols; j++) {
            const n = maximum[i][j] - allocation[i][j];
            if (n < 0) {
                alert(`Invalid input at P${i}, R${j}: allocation exceeds maximum`);
                return null;
            }
            row.push(n);
        }
        need.push(row);
    }
    displayMatrix('need', need, 'Need Matrix');
    const available = getResourceValues('totalResources');
    displayVector('available', available, 'Available Resources');
    document.getElementById('safeSeqBtn').disabled = false;
    // save for request simulation
    currentState = { allocation, maximum, need, available };
    showRequestPanel();
    return { allocation, maximum, need, available };
}

function findSafeSequence() {
    const res = calculateNeed();
    if (!res) return; // error
    const { allocation, need, available } = res;
    const pCount = need.length;
    const rCount = need[0].length;
    const work = available.slice();
    const finish = Array(pCount).fill(false);
    const safeSeq = [];

    let madeProgress;
    const steps = [];
    do {
        madeProgress = false;
        for (let i = 0; i < pCount; i++) {
            if (!finish[i]) {
                let canRun = true;
                for (let j = 0; j < rCount; j++) {
                    if (need[i][j] > work[j]) {
                        canRun = false;
                        break;
                    }
                }
                if (canRun) {
                    // simulate process completion
                    for (let j = 0; j < rCount; j++) {
                        work[j] += allocation[i][j];
                    }
                    finish[i] = true;
                    safeSeq.push(i);
                    steps.push({ process: i, work: work.slice() });
                    madeProgress = true;
                }
            }
        }
    } while (madeProgress);

    const stateContainer = document.getElementById('state');
    const seqContainer = document.getElementById('safeSequence');
    // step-by-step details
    let detailHtml = '';
    if (steps && steps.length) {
        detailHtml += '<h4>Step-by-step</h4>';
        detailHtml += '<ul>';
        steps.forEach(s => {
            detailHtml += `<li>Chose P${s.process}, Work =&gt; [${s.work.join(', ')}]</li>`;
        });
        detailHtml += '</ul>';
    }

    if (safeSeq.length === pCount) {
        stateContainer.innerHTML = '<strong>System is in a <span class="safe">SAFE</span> state.</strong>';
        seqContainer.innerHTML = `<p>Safe sequence: ${safeSeq.map(i => 'P' + i).join(' → ')}</p>${detailHtml}`;
    } else {
        stateContainer.innerHTML = '<strong>System is in an <span class="unsafe">UNSAFE</span> state.</strong>';
        seqContainer.innerHTML = `<p>No safe sequence found.</p>${detailHtml}`;
    }
}

function resetAll() {
    document.getElementById('processCount').value = 3;
    document.getElementById('resourceCount').value = 3;
    document.getElementById('tables').innerHTML = '';
    document.getElementById('available').innerHTML = '';
    document.getElementById('need').innerHTML = '';
    document.getElementById('safeSequence').innerHTML = '';
    document.getElementById('state').innerHTML = '';
    document.getElementById('requestPanel').style.display = 'none';
    document.getElementById('requestResult').innerHTML = '';
    document.getElementById('calcNeedBtn').disabled = true;
    document.getElementById('safeSeqBtn').disabled = true;
    currentState = null;
}

// request panel helpers
function showRequestPanel() {
    const panel = document.getElementById('requestPanel');
    panel.style.display = 'block';
    const select = document.getElementById('procSelect');
    select.innerHTML = '';
    currentState.need.forEach((_, idx) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.textContent = `P${idx}`;
        select.appendChild(opt);
    });
    select.addEventListener('change', buildRequestInputs);
    buildRequestInputs();
    document.getElementById('requestBtn').addEventListener('click', handleRequest);
}

function buildRequestInputs() {
    const idx = parseInt(document.getElementById('procSelect').value);
    const rCount = currentState.need[0].length;
    const container = document.getElementById('requestInputs');
    container.innerHTML = '';
    for (let j = 0; j < rCount; j++) {
        const label = document.createElement('label');
        label.textContent = `R${j}: `;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '0';
        inp.value = '0';
        inp.className = 'cell-input';
        inp.dataset.resource = j;
        label.appendChild(inp);
        container.appendChild(label);
    }
}

function handleRequest() {
    const pid = parseInt(document.getElementById('procSelect').value);
    const rCount = currentState.need[0].length;
    const request = [];
    const inputs = document.getElementById('requestInputs').querySelectorAll('input');
    inputs.forEach(inp => request.push(parseInt(inp.value) || 0));

    const needRow = currentState.need[pid];
    const avail = currentState.available.slice();
    // validation
    for (let j = 0; j < rCount; j++) {
        if (request[j] > needRow[j]) {
            document.getElementById('requestResult').innerHTML = '<span class="unsafe">Request exceeds need</span>';
            return;
        }
        if (request[j] > avail[j]) {
            document.getElementById('requestResult').innerHTML = '<span class="unsafe">Not enough available resources</span>';
            return;
        }
    }
    // pretend allocate
    const newAvail = avail.slice();
    const newAlloc = currentState.allocation.map(r => r.slice());
    const newNeed = currentState.need.map(r => r.slice());
    for (let j = 0; j < rCount; j++) {
        newAvail[j] -= request[j];
        newAlloc[pid][j] += request[j];
        newNeed[pid][j] -= request[j];
    }
    // safety check using banker routine
    const safe = checkSafety(newAlloc, newNeed, newAvail);
    document.getElementById('requestResult').innerHTML = safe ? '<span class="safe">Request can be granted (state remains safe)</span>' : '<span class="unsafe">Granting request would lead to unsafe state</span>';
}

function checkSafety(allocation, need, available) {
    const pCount = need.length;
    const rCount = need[0].length;
    const work = available.slice();
    const finish = Array(pCount).fill(false);
    let madeProgress;
    do {
        madeProgress = false;
        for (let i = 0; i < pCount; i++) {
            if (!finish[i]) {
                let canRun = true;
                for (let j = 0; j < rCount; j++) {
                    if (need[i][j] > work[j]) {
                        canRun = false;
                        break;
                    }
                }
                if (canRun) {
                    for (let j = 0; j < rCount; j++) {
                        work[j] += allocation[i][j];
                    }
                    finish[i] = true;
                    madeProgress = true;
                }
            }
        }
    } while (madeProgress);
    return finish.every(v => v === true);
}

// event listeners
window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('generateBtn').addEventListener('click', generateTables);
    document.getElementById('calcNeedBtn').addEventListener('click', calculateNeed);
    document.getElementById('safeSeqBtn').addEventListener('click', findSafeSequence);
    document.getElementById('resetBtn').addEventListener('click', resetAll);
});
