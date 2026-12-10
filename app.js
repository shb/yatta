addEventListener('DOMContentLoaded', () => {/*})*/

loadAll()

const main = document.querySelector('main')
main.addEventListener('pointerdown', startDrag)
main.addEventListener('pointermove', drag)
main.addEventListener('pointerup', finishDrag)
main.addEventListener('pointercancel', finishDrag)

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

function startDrag(event)
{
    const item = event.target.closest('li');
    if (!item || !item.closest('main')?.isSameNode(main)) return;

    if (item.classList.contains('empty')) return;

    gestureStart = Date.now();
    gestureCoords = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };

    sourceItem = item;
    item.setPointerCapture?.(event.pointerId);
}

function drag(event)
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
        if (Math.abs(dX) > aY) {
            gestureDirection = dX > 0 ? 'right' : 'left'
            if (gestureDirection == 'right' && aY < ROW_HEIGHT && !gesture)
                gesture = 'removing'
        } else {
            gestureDirection = dY > 0 ? 'down' : 'up'
            if (gestureLength > ROW_HEIGHT)
                gesture = 'moving'
            else if (!gesture)
                gesture = 'adding'
        }
    } else {
        gesture = null;
        gestureDirection = null;
    }

    sourceItem.classList.remove('moving', 'adding', 'removing')
    if (gesture) sourceItem.classList.add(gesture)

    sourceItem.classList.remove('up', 'right', 'down', 'left')
    if (gestureDirection) sourceItem.classList.add(gestureDirection)

    sourceItem.style.marginBottom = null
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
            }
            let currentTarget = document.elementFromPoint(event.clientX, event.clientY)
            if (currentTarget.tagName != 'LI') currentTarget = currentTarget.closest('li')
            if (currentTarget !== targetItem) {
                if (targetItem) {
                    targetItem.style.paddingBottom = null
                    targetItem.style.paddingTop = null
                }
            }
            if (currentTarget) {
                targetItem = currentTarget
                /*if (targetItem.classList.contains('empty'))
                {
                    targetItem.style.paddingBottom = null
                    targetItem.style.paddingTop = null
                }
                else
                {*/
                    bbox = targetItem.getBoundingClientRect()
                    const hY = bbox.top + bbox.height/2
                    if (event.clientY > hY) {
                        targetItem.style.paddingBottom = sourceItem.clientHeight+'px'
                        targetItem.style.paddingTop = null
                    } else {
                        targetItem.style.paddingBottom = null
                        targetItem.style.paddingTop = sourceItem.clientHeight+'px'
                    }
                /*}*/
            }
            break

        case 'removing':
            sourceItem.style.left = dX + 'px'
            break
    }
}

function finishDrag(event)
{
    if (!sourceItem || (event.pointerId !== undefined && gestureCoords && event.pointerId !== gestureCoords.pointerId)) return;

    switch (gesture)
    {
        case 'adding':
            addItem(sourceItem, gestureDirection)
            break

        case 'moving':
            if (targetItem)
            {
                bbox = targetItem.getBoundingClientRect()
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

            sourceItem.classList.add('sliding', 'out')
            sourceItem.style.left = Math.ceil(100*speed)+'vw'

            setTimeout(() => {
                sourceItem.remove()
                saveAll()
            }, 300)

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
    sourceItem.classList.remove('adding')
    sourceItem.classList.remove('moving')
    sourceItem.classList.remove('removing')
    sourceItem = null

    gestureCoords = null
    gesture = null
};

function addItem (sibling, direction)
{
    const list = sibling.closest('ul').id
    text = getPlaceholderFor(list)
    
    newItem = createItem(sibling, direction, text)
    newItem.style.left = '-100vw'
    newItem.classList.add('sliding', 'in')

    setTimeout(() => {
        newItem.style.left = 0
        setTimeout(() => {
            newItem.classList.remove('sliding')
            newItem.style.left = null
        }, 300)
    }, 5)

    saveAll()

    return newItem
}

function createItem (sibling, direction, text)
{
    const newItem = document.createElement('li')
    newItem.innerHTML = '<div>'+text+'</div>'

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

    return newItem
}

function setEmptyState (group)
{
    for (let child of window[group].children) {
        child.remove()
    }

    const emptyState = document.createElement('li')
    emptyState.classList.add('empty')
    emptyState.innerHTML = '<div>'+group+'</div>'
    window[group].appendChild(emptyState)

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
            list = JSON.parse(localStorage.getItem(group))
        } catch {
            list = []
        }

        let prev = setEmptyState(group)
        for (let item of list) {
console.log(item)
            prev = createItem(prev, 'up', item)
        }
    }
}

function saveAll ()
{
    for (let group of ['todo', 'doing', 'done'])
    {
        const list = []
        for (let child of window[group].children)
            list.push(child.innerText)

        if (list.length > 0) {
            localStorage.setItem(group, JSON.stringify(list))
        } else {
            setEmptyState(group)
        }
    }
}

function getPlaceholderFor (list)
{
    const i = Math.floor(Math.random() * placeholders[list].length)
    return placeholders[list][i]
}

const placeholders = {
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

/*addEventListener('DOMContentLoaded', () => {*/});