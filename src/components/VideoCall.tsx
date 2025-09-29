import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useUserMedia } from '../hooks/useUserMedia';
import { useMediasoup } from '../hooks/useMediasoup';
import { ParticipantVideo } from './ParticipantVideo';
import { MediaControls } from './MediaControls';
import type { RoomJoinData } from '../types/socket.types';

export const VideoCall: React.FC = () => {
    const [roomId, setRoomId] = useState('');
    const [userName, setUserName] = useState('');
    const [isJoining, setIsJoining] = useState(false);

    const { socket, isConnected, connectionError, isConnecting } = useSocket();
    const {
        localStream,
        isVideoEnabled,
        isAudioEnabled,
        mediaError,
        isInitializing,
        initializeMedia,
        toggleVideo,
        toggleAudio,
        stopMedia,
        getVideoTrack,
        getAudioTrack,
    } = useUserMedia();

    const {
        participants,
        isJoined,
        error: mediasoupError,
        joinRoom,
        leaveRoom,
        produceMedia,
    } = useMediasoup(socket);

    // Handle joining room
    const handleJoinRoom = async () => {
        if (!roomId.trim() || !userName.trim()) {
            alert('Please enter both room ID and your name');
            return;
        }

        if (!socket || !isConnected) {
            alert('Not connected to server');
            return;
        }

        setIsJoining(true);

        try {
            // Initialize user media first
            await initializeMedia();

            // Join the room
            const userId = `user_${Date.now()}`;
            await joinRoom({
                roomId: roomId.trim(),
                userId,
                peerName: userName.trim(),
            } as RoomJoinData);

            // Start producing media after joining
            const videoTrack = getVideoTrack();
            const audioTrack = getAudioTrack();

            if (videoTrack) {
                await produceMedia(videoTrack);
            }
            if (audioTrack) {
                await produceMedia(audioTrack);
            }

        } catch (error) {
            console.error('Failed to join room:', error);
            alert(`Failed to join room: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsJoining(false);
        }
    };

    // Handle leaving room
    const handleLeaveRoom = () => {
        leaveRoom();
        stopMedia();
    };

    // Handle video toggle
    const handleToggleVideo = async () => {
        if (!localStream) return;

        toggleVideo();

        // If we're enabling video and don't have a producer yet, create one
        if (!isVideoEnabled && isJoined) {
            const videoTrack = getVideoTrack();
            if (videoTrack && videoTrack.enabled) {
                try {
                    await produceMedia(videoTrack);
                } catch (error) {
                    console.error('Failed to produce video:', error);
                }
            }
        }
    };

    // Handle audio toggle
    const handleToggleAudio = async () => {
        if (!localStream) return;

        toggleAudio();

        // If we're enabling audio and don't have a producer yet, create one
        if (!isAudioEnabled && isJoined) {
            const audioTrack = getAudioTrack();
            if (audioTrack && audioTrack.enabled) {
                try {
                    await produceMedia(audioTrack);
                } catch (error) {
                    console.error('Failed to produce audio:', error);
                }
            }
        }
    };

    // Create local participant for display
    const localParticipant = {
        id: 'local',
        name: userName || 'You',
    };

    // Calculate grid layout
    const totalParticipants = participants.length + (isJoined ? 1 : 0);
    const getGridClass = () => {
        if (totalParticipants <= 1) return 'grid-1';
        if (totalParticipants <= 4) return 'grid-2x2';
        if (totalParticipants <= 6) return 'grid-2x3';
        return 'grid-3x3';
    };

    if (!isConnected) {
        return (
            <div className="video-call">
                <div className="connection-status">
                    <h2>
                        {isConnecting ? 'Connecting to server...' : 'Connection Failed'}
                    </h2>
                    {connectionError ? (
                        <div className="error">
                            <h3>Connection Error</h3>
                            <p>{connectionError}</p>
                            <div className="connection-help">
                                <p><strong>Possible solutions:</strong></p>
                                <ul>
                                    <li>Make sure the mediasoup server is running on localhost:3000</li>
                                    <li>Check your internet connection</li>
                                    <li>Try refreshing the page</li>
                                    <li>Ensure your firewall allows WebSocket connections</li>
                                </ul>
                                <p>
                                    <strong>Note:</strong> This frontend requires a running mediasoup server.
                                    See the README for server setup instructions.
                                </p>
                                <button
                                    className="join-button"
                                    onClick={() => window.location.reload()}
                                >
                                    Retry Connection
                                </button>
                            </div>
                        </div>
                    ) : isConnecting ? (
                        <p>Establishing WebSocket connection...</p>
                    ) : null}
                </div>
            </div>
        );
    }

    if (!isJoined) {
        return (
            <div className="video-call">
                <div className="join-form">
                    <h1>Join Video Conference</h1>

                    {(mediaError || mediasoupError) && (
                        <div className="error">
                            {mediaError || mediasoupError}
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="roomId">Room ID:</label>
                        <input
                            id="roomId"
                            type="text"
                            value={roomId}
                            onChange={(e) => setRoomId(e.target.value)}
                            placeholder="Enter room ID"
                            disabled={isJoining}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="userName">Your Name:</label>
                        <input
                            id="userName"
                            type="text"
                            value={userName}
                            onChange={(e) => setUserName(e.target.value)}
                            placeholder="Enter your name"
                            disabled={isJoining}
                        />
                    </div>

                    <button
                        onClick={handleJoinRoom}
                        disabled={isJoining || isInitializing}
                        className="join-button"
                    >
                        {isJoining || isInitializing ? 'Joining...' : 'Join Room'}
                    </button>

                    <div className="connection-info">
                        <p>Status: {isConnected ? '✅ Connected' : '❌ Disconnected'}</p>
                        <p>Participants will see your camera and microphone</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="video-call">
            <div className="call-header">
                <h2>Room: {roomId}</h2>
                <p>Participants: {totalParticipants}</p>
            </div>

            <div className={`participants-grid ${getGridClass()}`}>
                {/* Local video */}
                <ParticipantVideo
                    participant={localParticipant}
                    isLocal={true}
                    stream={localStream || undefined}
                />

                {/* Remote participants */}
                {participants.map((participant) => (
                    <ParticipantVideo
                        key={participant.id}
                        participant={participant}
                        isLocal={false}
                    />
                ))}
            </div>

            <MediaControls
                isVideoEnabled={isVideoEnabled}
                isAudioEnabled={isAudioEnabled}
                onToggleVideo={handleToggleVideo}
                onToggleAudio={handleToggleAudio}
                onLeaveRoom={handleLeaveRoom}
                isJoined={isJoined}
            />

            {mediasoupError && (
                <div className="error-banner">
                    Error: {mediasoupError}
                </div>
            )}
        </div>
    );
};