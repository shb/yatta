import { registerSW } from 'virtual:pwa-register'

import { loadAll, saveAll, addItem, removeItem } from './data.js'
import * as sectionModal from './section-modal.js'

const main = document.querySelector('main')

main?.addEventListener('pointerdown', startGesture)
main?.querySelectorAll('ul').forEach((list) => {
    list.addEventListener('pointerdown', startLongPress)
})
window.addEventListener('pointermove', trackLongPress)
window.addEventListener('pointerup', endLongPress)
window.addEventListener('pointercancel', endLongPress)
main?.addEventListener('input', (event) => {
    if (event.target instanceof HTMLElement && event.target.isContentEditable)
        saveAll()
})

const ROW_HEIGHT = 40
const JUST_A_TWITCH = 8
const LONG_PRESS_DELAY = 500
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
let longPress = null

function startLongPress(event)
{
    if (event.button !== 0) return

    if (longPress)
        clearTimeout(longPress.timer)

    const group = event.currentTarget
    const press = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        active: false,
        timer: null
    }
    longPress = press
    press.timer = setTimeout(() => {
        if (longPress === press) {
            press.active = true
            sectionModal.open(group)
        }
    }, LONG_PRESS_DELAY)
}

function trackLongPress(event)
{
    if (!longPress || event.pointerId !== longPress.pointerId || longPress.active) return

    if (Math.hypot(event.clientX - longPress.x, event.clientY - longPress.y) > JUST_A_TWITCH) {
        clearTimeout(longPress.timer)
        longPress = null
    }
}

function endLongPress(event)
{
    if (!longPress || event.pointerId !== longPress.pointerId) return

    clearTimeout(longPress.timer)
    longPress = null
}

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
    if (longPress?.active && event.pointerId === longPress.pointerId) return;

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

loadAll()
registerSW({ immediate: true })
