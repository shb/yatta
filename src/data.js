export function addItem (sibling, direction)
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

    return newItem
}

export  function removeItem (item)
{
    item.classList.add('sliding', 'out')
    item.style.left = '100vw'

    setTimeout(() => {
        item.remove()
        saveAll()
    }, 500)
}

export function setEmptyState (group)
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

export function loadAll ()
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

export function saveAll ()
{
    for (let group of ['todo', 'doing', 'done'])
    {
        const element = document.getElementById(group)
        if (!element) {
            localStorage.removeItem(group)
            continue
        }

        const list = []
        for (let child of element.children)
        if (!child.classList.contains('empty'))
            list.push(child.innerText)

        localStorage.setItem(group, JSON.stringify(list))
        if (!list.length)
            setEmptyState(group)
    }
}

export const placeholders =
{
    pickOne: function(list)
    {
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
