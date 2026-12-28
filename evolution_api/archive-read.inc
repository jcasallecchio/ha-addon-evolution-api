        async readRemoteArchives() {
            const name = 'regular_low'
            return appStatePatchMutex.mutex(name, async () => {
                let state = newLTHashState()
                const observed = new Map()
                const connection = appStateConnection
                for (let pageNumber = 0; pageNumber < 12; pageNumber++) {
                    if (!isAppStateConnectionActive(connection)) throw Error('Disconnected')
                    const reply = await appStateQuery({
                        tag: 'collection',
                        attrs: { name, version: String(state.version), return_snapshot: String(pageNumber === 0) }
                    })
                    const page = (await extractSyncdPatches(reply, downloadOptions, getMediaHost()))[name]
                    if (!page || (!pageNumber && !page.snapshot && !page.patches?.length)) throw Error('Snapshot unavailable')
                    const next = await applyAppStatePage(name, page, state,
                        ids => Promise.resolve(authState.keys.get('app-state-sync-key', ids)),
                        downloadOptions, getMediaHost(), { snapshot: true, patch: true }, state.version)
                    if (page.snapshot) observed.clear()
                    for (const mutation of Object.values(next.mutations)) {
                        const [kind, jid] = mutation.index
                        const value = mutation.syncAction.value?.archiveChatAction?.archived
                        if (kind === 'archive' && typeof jid === 'string' && jid && typeof value === 'boolean') observed.set(jid, value)
                    }
                    if (!isAppStateConnectionActive(connection)) throw Error('Session changed')
                    if (!page.hasMorePatches) return observed
                    if (next.state.version <= state.version) throw Error('Pagination stalled')
                    state = next.state
                }
                throw Error('Incomplete snapshot')
            })
        },
