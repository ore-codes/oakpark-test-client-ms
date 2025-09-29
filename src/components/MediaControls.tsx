import React from 'react';

interface MediaControlsProps {
    isVideoEnabled: boolean;
    isAudioEnabled: boolean;
    onToggleVideo: () => void;
    onToggleAudio: () => void;
    onLeaveRoom: () => void;
    isJoined: boolean;
}

export const MediaControls: React.FC<MediaControlsProps> = ({
    isVideoEnabled,
    isAudioEnabled,
    onToggleVideo,
    onToggleAudio,
    onLeaveRoom,
    isJoined
}) => {
    if (!isJoined) {
        return null;
    }

    return (
        <div className="media-controls">
            <button
                className={`control-button ${isVideoEnabled ? 'enabled' : 'disabled'}`}
                onClick={onToggleVideo}
                title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
            >
                {isVideoEnabled ? '📹' : '📹🚫'}
                <span className="control-label">
                    {isVideoEnabled ? 'Camera On' : 'Camera Off'}
                </span>
            </button>

            <button
                className={`control-button ${isAudioEnabled ? 'enabled' : 'disabled'}`}
                onClick={onToggleAudio}
                title={isAudioEnabled ? 'Mute microphone' : 'Unmute microphone'}
            >
                {isAudioEnabled ? '🎤' : '🎤🚫'}
                <span className="control-label">
                    {isAudioEnabled ? 'Mic On' : 'Mic Off'}
                </span>
            </button>

            <button
                className="control-button leave-button"
                onClick={onLeaveRoom}
                title="Leave room"
            >
                🚪
                <span className="control-label">Leave</span>
            </button>
        </div>
    );
};