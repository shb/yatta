addEventListener('DOMContentLoaded', () =>
{
  const main = document.querySelector('main');

  let direction = 0;
  let draggedItem = null;
  let itemHeight = '1ex';
  // Drag'n'drop state (gesture):
  // - adding
  // - moving
  let dragState = null;
  let dragStart = null;
  let touchStart = 0;

    main.addEventListener('pointerdown', startDrag);
    main.addEventListener('pointermove', drag);
    main.addEventListener('pointerup', finishDrag);
    main.addEventListener('pointercancel', finishDrag);

  function startDrag (event)
  {
    const item = event.target.closest('li');
    if (!item || !item.closest('main')?.isSameNode(main)) return;

    touchStart = Date.now();
    draggedItem = item;
    dragStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    item.setPointerCapture?.(event.pointerId);
  }

  function drag (event)
  {
    if (!draggedItem || !dragStart || event.pointerId !== dragStart.pointerId) return;

    const dY = event.clientY - dragStart.y;
    const aY = Math.abs(dY);

    // Decide drag'n'drop mode and direction:
    //   adding - adding a new adiacent item
    //   moving - moving the item to a new position
    if (aY > 8 && (Date.now() - touchStart) > 200) {
        if (!dragState)
            navigator.vibrate?.(20)
        if (aY > 40)
            dragState = 'moving'
        else
            dragState = 'adding'

        // Direction:
        //   < 0 - before the item (upward)
        //   > 0 - after the item (downward)
        direction = dY / aY;
    } else {
        direction = 0;
        dragState = null;
    }

    if (dragState) draggedItem.classList.add(dragState)
    switch (dragState)
    {
        case 'adding':
            draggedItem.classList.remove('moving')
            if (direction > 0) {
                draggedItem.style.paddingBottom = null
                draggedItem.style.paddingTop = 'calc('+itemHeight+' + '+aY+'px)'
            } else {
                draggedItem.style.paddingBottom = 'calc('+itemHeight+' + '+aY+'px)'
                draggedItem.style.paddingTop = null
            }
            break
        case 'moving':
            draggedItem.classList.remove('adding')
            draggedItem.style.paddingBottom = null
            draggedItem.style.paddingTop = null
            draggedItem.style.top = dY+'px'
            break
        default:
            draggedItem.classList.remove('adding')
            draggedItem.classList.remove('moving')
            draggedItem.style.paddingBottom = null
            draggedItem.style.paddingTop = null
    }
  }

  function finishDrag (event)
  {
    if (!draggedItem || (event.pointerId !== undefined && dragStart && event.pointerId !== dragStart.pointerId)) return;

    if (dragState == 'adding') {
        const newItem = document.createElement('li')
        newItem.style.left = '-100vw'
        newItem.classList.add('sliding')
        newItem.innerHTML = '<div>text</div>'
        draggedItem.insertAdjacentElement(direction > 0? 'beforebegin' : 'afterend', newItem)
        setTimeout(() => {
            newItem.style.left = 0
            setTimeout(() => {
                newItem.classList.remove('sliding')
                newItem.style.left = null
            }, 1000)
        }, 5)
    }

    draggedItem.style.paddingBottom = null;
    draggedItem.style.paddingTop = null;
    draggedItem.classList.remove('adding');
    draggedItem.classList.remove('moving');
    draggedItem = null;
    dragStart = null;
    dragState = null;
  };
});