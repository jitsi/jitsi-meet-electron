import React, { Component } from 'react';
import { connect } from 'react-redux';

import type { IConference, IState } from '../../../types';
import { Conference, formatConferenceName } from '../../conference';
import config from '../../config';
import Spinner from '../../shared/components/Spinner';
import { createConferenceObjectFromURL } from '../../utils';

interface IProps {
    _serverURL?: string;
}

interface IMeetingAppState {
    conference: IConference | null;
}

/**
 * Main component encapsulating the Meeting Window application.
 */
class MeetingApp extends Component<IProps, IMeetingAppState> {
    _removeConferenceListener: (() => void) | undefined;
    _removeProtocolDataListener: (() => void) | undefined;

    /**
     * Initializes a new {@code MeetingApp} instance.
     *
     * @inheritdoc
     */
    constructor(props: IProps) {
        super(props);

        document.title = config.appName;

        this.state = {
            conference: null
        };
    }

    /**
     * Implements React's {@link Component#componentDidMount()}.
     *
     * @returns {void}
     */
    componentDidMount() {
        // Meeting window: set conference data when main process sends it.
        this._removeConferenceListener = window.jitsiElectronApp.ipc.addListener(
            'navigate-to-conference',
            (conference: any) => {
                if (conference && typeof conference === 'object' && conference.room) {
                    this._setConference(conference);
                } else {
                    console.warn('Invalid conference object received over IPC');
                }
            }
        );

        this._removeProtocolDataListener = window.jitsiElectronApp.ipc.addListener(
            'protocol-data-msg',
            (inputURL: string) => {
                let parsedURL = inputURL;

                // Remove trailing slash if one exists.
                if (parsedURL.slice(-1) === '/') {
                    parsedURL = parsedURL.slice(0, -1);
                }

                const conference = createConferenceObjectFromURL(
                    parsedURL,
                    this.props._serverURL || config.defaultServerURL
                );

                if (conference?.room) {
                    window.jitsiElectronApp.ipc.send('open-meeting-window', conference);
                }
            }
        );

        // send notification to main process
        window.jitsiElectronApp.ipc.send('renderer-ready');
    }

    /**
     * Implements React's {@link Component#componentWillUnmount()}.
     *
     * @returns {void}
     */
    componentWillUnmount() {
        if (this._removeConferenceListener) {
            this._removeConferenceListener();
        }

        if (this._removeProtocolDataListener) {
            this._removeProtocolDataListener();
        }
    }

    /**
     * Stores the conference and updates the window title to the call name.
     *
     * @param {IConference} conference - Conference details.
     * @returns {void}
     */
    _setConference(conference: IConference) {
        const serverURL = conference.serverURL
            || this.props._serverURL
            || config.defaultServerURL;
        let roomName = conference.room;

        try {
            const url = new URL(conference.room, serverURL);

            roomName = url.pathname.split('/').pop() || roomName;
        } catch {
            // Keep the raw room name if it cannot be parsed as a URL.
        }

        document.title = formatConferenceName(roomName) || config.appName;
        this.setState({ conference });
    }

    /**
     * Implements React's {@link Component#render()}.
     *
     * @inheritdoc
     * @returns {ReactElement}
     */
    render() {
        const { conference } = this.state;

        // Wait for the IPC message to deliver the conference details.
        if (!conference) {
            return (
                <div
                    style = {{
                        display: 'flex',
                        height: '100vh',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                    <Spinner size = 'large' />
                </div>
            );
        }

        return (
            <Conference conference = { conference } />
        );
    }
}

/**
 * Maps (parts of) the redux state to the React props.
 *
 * @param {Object} state - The redux state.
 * @returns {Props}
 */
function _mapStateToProps(state: IState) {
    return {
        _serverURL: state.settings.serverURL
    };
}

export default connect(_mapStateToProps)(MeetingApp);
