import { registerSW } from 'virtual:pwa-register'

const main = document.querySelector('main')

loadAll()

main?.addEventListener('pointerdown', startGesture)
main?.addEventListener('input', (event) => {
    if (event.target instanceof HTMLElement && event.target.isContentEditable)
        saveAll()
})

const ROW_HEIGHT = 40
const JUST_A_TWITCH = 8
const itemHeight = '1ex'

// Drag'n'drop state (gesture):
//   adding - adding a new adiacent item
//   moving - moving the item to a new position
//   removing - removing the item from the list
let gesture = null

// Direction: up, right, down, left
let gestureDirection = null

let gestureStart = 0
let gestureCoords = null
let gestureLength = 0

let sourceItem = null
let targetItem = null

function startGesture(event)
{
    const item = event.target.closest('li');
    if (!item || !main?.contains(item)) return;

    if (item.classList.contains('empty')) return;

    gestureStart = Date.now();
    gestureCoords = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };

    sourceItem = item;
    sourceItem.setPointerCapture?.(event.pointerId);
    sourceItem.addEventListener('pointermove', doGesture)
    sourceItem.addEventListener('pointerup', finishGesture)
    sourceItem.addEventListener('pointercancel', finishGesture)
}

function doGesture(event)
{
    if (!sourceItem || !gestureCoords || event.pointerId !== gestureCoords.pointerId) return;

    const dX = event.clientX - gestureCoords.x
    const dY = event.clientY - gestureCoords.y
        , aY = Math.abs(dY)
    
    gestureLength = Math.hypot(dX, dY)

    // Detect gesture
    if (gestureLength > JUST_A_TWITCH) {
        event.preventDefault()  // ?

        // Classify gesture
        if (!gesture && Math.abs(dX) > aY) {
            gestureDirection = dX > 0 ? 'right' : 'left'
            if (gestureDirection == 'right' && aY < ROW_HEIGHT && !gesture)
                gesture = 'removing'
        } else {
            if (aY > ROW_HEIGHT)
                gesture = 'moving'
            else if (!gesture)
                gesture = 'adding'
            if (gesture)
                gestureDirection = dY > 0 ? 'down' : 'up'
        }
    } else {
        gesture = null;
        gestureDirection = null;
        if (targetItem) {
            targetItem.style.paddingBottom = null
            targetItem.style.paddingTop = null
        }
    }

    sourceItem.classList.remove('moving', 'adding', 'removing')
    sourceItem.classList.remove('up', 'right', 'down', 'left')
    if (gesture) {
        sourceItem.classList.add(gesture)
        if (gestureDirection)
            sourceItem.classList.add(gestureDirection)
    }

    sourceItem.style.marginBottom = null
    sourceItem.style.marginTop = null
    sourceItem.style.paddingBottom = null
    sourceItem.style.paddingTop = null
    sourceItem.style.left = null
    sourceItem.style.top = null

    switch (gesture)
    {
        case 'adding':
            switch (gestureDirection) {
                case 'down':
                    sourceItem.style.paddingBottom = null
                    sourceItem.style.paddingTop = 'calc('+itemHeight+' + '+aY+'px)'
                    break
                case 'up':
                    sourceItem.style.paddingBottom = 'calc('+itemHeight+' + '+aY+'px)'
                    sourceItem.style.paddingTop = null
                    break
            }
            break

        case 'moving':
            sourceItem.style.paddingBottom = null
            sourceItem.style.paddingTop = null

            switch (gestureDirection) {
                case 'up':
                    sourceItem.style.top = dY + 'px'
                    sourceItem.style.marginTop = '-'+sourceItem.clientHeight+'px'
                    break
                case 'down':
                    sourceItem.style.top = dY + 'px'
                    sourceItem.style.marginBottom = '-'+sourceItem.clientHeight+'px'
                    break
                default:
                    sourceItem.style.top = null
                    sourceItem.style.marginBottom = null
            }

            let currentTarget = document.elementFromPoint(event.clientX, event.clientY)
            if (currentTarget.tagName.toUpperCase() != 'LI')
                currentTarget = currentTarget.closest('li')

            if (currentTarget)
            {
                if (currentTarget.classList.contains('empty')) {
                    currentTarget.style.paddingBottom = Math.ceil(sourceItem.clientHeight/2)+'px'
                    currentTarget.style.paddingTop = Math.ceil(sourceItem.clientHeight/2)+'px'
                } else {
                    const bbox = currentTarget.getBoundingClientRect()
                    const hY = bbox.top + bbox.height/2
                    if (event.clientY > hY) {
                        currentTarget.style.paddingBottom = sourceItem.clientHeight+'px'
                        currentTarget.style.paddingTop = null
                    } else {
                        currentTarget.style.paddingBottom = null
                        currentTarget.style.paddingTop = sourceItem.clientHeight+'px'
                    }
                }
                if (currentTarget !== targetItem) {
                    if (targetItem) {
                        targetItem.style.paddingBottom = null
                        targetItem.style.paddingTop = null
                    }
                    targetItem = currentTarget
                }
            }
            break

        case 'removing':
            sourceItem.style.left = dX + 'px'
            break
    }
}

function finishGesture(event)
{
    if (!sourceItem || (event.pointerId !== undefined && gestureCoords && event.pointerId !== gestureCoords.pointerId)) return;

    sourceItem.removeEventListener('pointermove', doGesture)
    sourceItem.removeEventListener('pointerup', finishGesture)
    sourceItem.removeEventListener('pointercancel', finishGesture)

    switch (gesture)
    {
        case 'adding':
            addItem(sourceItem, gestureDirection)
            break

        case 'moving':
            if (targetItem)
            {
                const bbox = targetItem.getBoundingClientRect()
                const hY = bbox.top + bbox.height / 2
                if (event.clientY > hY) {
                    targetItem.insertAdjacentElement('afterend', sourceItem)
                } else {
                    targetItem.insertAdjacentElement('beforebegin', sourceItem)
                }
                if (targetItem.classList.contains('empty'))
                    targetItem.remove()

                saveAll()
            }
            break

        case 'removing':
            const speed = gestureLength / (Date.now() - gestureStart)
            if (speed < 1) break

            removeItem(sourceItem)

            gesture = null
            gestureCoords = null
            return
    }

    if (targetItem) {
        targetItem.style.paddingBottom = null
        targetItem.style.paddingTop = null
    }
    targetItem = null

    sourceItem.style.left = null
    sourceItem.style.top = null
    sourceItem.style.marginBottom = null
    sourceItem.style.marginTop = null
    sourceItem.style.paddingBottom = null
    sourceItem.style.paddingTop = null
    sourceItem.classList.remove('adding', 'moving', 'removing')
    sourceItem.classList.remove('up', 'right', 'down', 'left')
    sourceItem = null

    gestureCoords = null
    gesture = null
};

/*function selectItem(event)
{
console.log(event.target)
    if (event.target.tagName.toUpperCase() === 'DIV')
        event.target.contentEditable = true
}
function unselectItem(event)
{
console.log(event.target)
    if (event.target.tagName.toUpperCase() === 'DIV')
        event.target.contentEditable = false
}*/

function addItem (sibling, direction)
{
    const list = sibling.closest('ul').id
    const text = placeholders.pickOne(list)
    
    const newItem = createItem(sibling, direction, text)
    newItem.style.left = '-100vw'
    newItem.classList.add('sliding', 'in')

    setTimeout(() => {
        newItem.style.left = 0
        setTimeout(() => {
            newItem.classList.remove('sliding', 'in')
            newItem.style.left = null
        }, 500)
    }, 5)

    saveAll()

    return newItem
}

function createItem (sibling, direction, text)
{
    const newItem = document.createElement('li')
    newItem.innerHTML = '<div contenteditable="true">'+text+'</div>'

    switch (direction) {
        case 'up':
            sibling.insertAdjacentElement('afterend', newItem)
            break
        case 'down':
            sibling.insertAdjacentElement('beforebegin', newItem)
            break
    }

    if (sibling.classList.contains('empty'))
        sibling.remove()

    //newItem.addEventListener('click', selectItem)
    //newItem.addEventListener('blur', unselectItem)

    return newItem
}

function removeItem (item)
{
    item.classList.add('sliding', 'out')
    item.style.left = '100vw'

    setTimeout(() => {
        item.remove()
        saveAll()
    }, 500)
}

function setEmptyState (group)
{
    const list = document.getElementById(group)
    for (let child of list.children) {
        child.remove()
    }

    const emptyState = document.createElement('li')
    emptyState.classList.add('empty')
    emptyState.innerHTML = '<div>'+group+'</div>'
    list.appendChild(emptyState)

    emptyState.addEventListener('click', () => {
        addItem(emptyState, 'down')
    })

    return emptyState
}

function loadAll ()
{
    for (let group of ['todo', 'doing', 'done'])
    {
        let list = []
        try {
            list = JSON.parse(localStorage.getItem(group) || '[]') || []
        } catch {
            list = []
        }

        let prev = setEmptyState(group)
        for (let item of list) {
            prev = createItem(prev, 'up', item)
        }
    }
}

function saveAll ()
{
    for (let group of ['todo', 'doing', 'done'])
    {
        const list = []
        for (let child of document.getElementById(group).children)
        if (!child.classList.contains('empty'))
            list.push(child.innerText)

        localStorage.setItem(group, JSON.stringify(list))

        if (!list.length)
            setEmptyState(group)
    }
}

var placeholders = {
    pickOne: function(list) {
        const i = Math.floor(Math.random() * placeholders[list].length)
        return this[list][i]
    },
    todo: [
    "Protect your peace today",
    "Do something imperfectly on purpose",
    "Forgive yourself for yesterday's list",
    "Celebrate a tiny win",
    "Lower the bar on one hard thing",
    "Let go of what you can't control",
    "Do one nice thing for future-you",
    "Remember how far you've come",
    "Say no to something draining",
    "Pick just one real priority today",
    "Notice three things going right",
    "Leave space to just exist today",
    "Be kind to yourself when stuck",
    "Close the laptop when you're done",
    "Choose progress over perfection",
    "Give someone your full attention",
    "Make time for something purely fun",
    "Stop rushing through the easy parts",
    "Trust that enough is enough today",
    "Ask for help before burning out",
    "Disconnect guilt-free tonight",
    "Keep a promise to yourself",
    "Leave room for a happy accident",
    "End the day on a gentle note",
    "Go live your actual life"
    ],

    doing: [
    "Unclench your jaw right now",
    "Drink some actual water",
    "Close 10 of those open tabs",
    "Step outside and look at the sky",
    "Do that 5-minute task you're avoiding",
    "Drop your shoulders from your ears",
    "Text someone you miss",
    "Delete 5 blurry camera roll photos",
    "Take three slow, honest breaths",
    "Clear one square foot of your desk",
    "Stretch like a waking cat",
    "Put your phone down for 10 minutes",
    "Reply to that text from 3 days ago",
    "Look out a window at something far",
    "Eat a meal away from a screen",
    "Tidy your space for two minutes",
    "Unsubscribe from one noisy email",
    "Listen to one song with zero screens",
    "Put away three out-of-place things",
    "Rest your eyes from pixels for 60s",
    "Break a scary task into a 2-min step",
    "Prep tomorrow's mug or outfit",
    "Stand up and shake out the stiffness",
    "Single-task for the next 10 minutes",
    "Mute a chat draining your battery"
    ],

    done: [
    "Survived today's chaos with grace",
    "Drank water instead of just caffeine",
    "Checked a box just for the dopamine",
    "Let a minor annoyance slide right off",
    "Took a real breath before reacting",
    "Showed up even when energy was low",
    "Finished the thing I was overthinking",
    "Gave my eyes a break from pixels",
    "Said no without writing an apology",
    "Tidied one tiny corner of my world",
    "Sent that text I kept putting off",
    "Chose rest over fake productivity",
    "Did the bare minimum and called it good",
    "Stretched out the desk-chair stiffness",
    "Kept one small promise to myself",
    "Step away from the screen for a bit",
    "Celebrated progress instead of perfection",
    "Closed the tabs I was never reading",
    "Ate lunch like an actual human being",
    "Let go of something out of my hands",
    "Made tomorrow slightly easier for me",
    "Listened without planning my reply",
    "Found one good moment in a busy day",
    "Stopped working when I was actually done",
    "Made it through today—counts as a win"
    ]
};

registerSW({ immediate: true })
