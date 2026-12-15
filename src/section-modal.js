import { saveAll } from "./data"

let popup = null
let groupName = null
let fade = null
let strike = null
let ok = null
let remove = null

let selectedGroup = null

export function open(group)
{
    popup = document.querySelector('dialog#popup')
    groupName = popup.querySelector('#group-name')
    fade = popup.querySelector('#group-fade')
    strike = popup.querySelector('#group-strike')
    ok = popup.querySelector('button[data-action="ok"]')
    remove = popup.querySelector('button[data-action="remove"]')
    
    selectedGroup = group
    
    popup.showModal()
    
    groupName.value = selectedGroup.dataset.name
    groupName.addEventListener('input', changeName)

    fade.checked = selectedGroup.dataset.fade !== undefined
    fade.addEventListener('change', changeFade)

    strike.checked = selectedGroup.dataset.strike !== undefined
    strike.addEventListener('change', changeStrike)

    ok.addEventListener('click', close)

    remove.disabled = (main?.querySelectorAll('ul').length ?? 0) <= 1
    remove.addEventListener('click', removeSection)
}

function changeName()
{
    selectedGroup.dataset.name = groupName.value
    saveAll()
}

function changeFade()
{
    if (fade.checked)
        selectedGroup.dataset.fade = ''
    else
        delete selectedGroup.dataset.fade
    saveAll()
}

function changeStrike()
{
    if (strike.checked)
        selectedGroup.dataset.strike = ''
    else
        delete selectedGroup.dataset.strike
    saveAll()
}

function removeSection ()
{
    if (selectedGroup) {
        selectedGroup.classList.add('sliding', 'out')
        selectedGroup.style.left = '100vw'
        
        const exGroup = selectedGroup
        setTimeout(() => {
            exGroup.remove()
            saveAll()
        }, 500)
    }

    close()
}

function close()
{
    ok.removeEventListener('click', close)
    remove.removeEventListener('click', removeSection)

    groupName.removeEventListener('input', changeName)
    fade.removeEventListener('change', changeFade)
    strike.removeEventListener('change', changeStrike)

    popup.close()

    selectedGroup = null
}
