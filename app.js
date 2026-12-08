addEventListener('DOMContentLoaded', () =>
{
  const main = document.querySelector('main');
  const doing = document.querySelector('main > .doing');
  const todo = document.querySelector('main > .todo');

  let adding = null;
  let dragging = null;
  let direction = 0;
  let draggedItem = null;
  let itemHeight = '1ex';
  let dragStart = null;

  for (let list of [doing, todo]) {
    list.addEventListener('pointerdown', startDrag);
    list.addEventListener('pointermove', drag);
    list.addEventListener('pointerup', finishDrag);
    list.addEventListener('pointercancel', finishDrag);
  }

  function startDrag (event)
  {
    const item = event.target.closest('li');
    if (!item || !item.closest('main')?.isSameNode(main)) return;

    draggedItem = item;
    dragStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    item.setPointerCapture?.(event.pointerId);
  }

  function drag (event)
  {
    if (!draggedItem || !dragStart || event.pointerId !== dragStart.pointerId) return;

    const dY = event.clientY - dragStart.y;
    const aY = Math.abs(dY);

    if (aY >= 5)
    {
        direction = dY / aY;

        if (aY > 40) {
            adding = !(dragging = true);
            draggedItem.style.height = null;
        } else {
            dragging = !(adding = true);
        }

        if (dragging) {
            draggedItem.classList.add('drag');
        } else {
            draggedItem.classList.remove('drag');
        }

        if (adding) {
            draggedItem.classList.add('add');
            if (direction > 0) {
                draggedItem.style.paddingBottom = null;
                draggedItem.style.paddingTop = 'calc('+itemHeight+' + '+aY+'px)';
            } else {
                draggedItem.style.paddingBottom = 'calc('+itemHeight+' + '+aY+'px)';
                draggedItem.style.paddingTop = null;
            }
        } else {
            draggedItem.style.paddingBottom = null;
            draggedItem.style.paddingTop = null;
            draggedItem.classList.remove('add');
        }

        if (direction > 0) {
            draggedItem.classList.remove('up');
            draggedItem.classList.add('down');
        } else if (direction < 0) {
            draggedItem.classList.remove('down');
            draggedItem.classList.add('up');
        } else {
            draggedItem.classList.remove('down');
            draggedItem.classList.remove('up');
        }
    }
  }

  function finishDrag (event)
  {
    if (!draggedItem || (event.pointerId !== undefined && dragStart && event.pointerId !== dragStart.pointerId)) return;

    draggedItem.style.paddingBottom = null;
    draggedItem.style.paddingTop = null;
    draggedItem.classList.remove('add');
    draggedItem.classList.remove('drag');
    draggedItem.classList.remove('down');
    draggedItem.classList.remove('up');
    draggedItem = null;
    dragStart = null;
  };
});