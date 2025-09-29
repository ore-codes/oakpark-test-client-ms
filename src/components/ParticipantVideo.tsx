import React, { useEffect, useRef } from 'react';
import type { Participant } from '../types/socket.types';

interface ParticipantVideoProps {
    participant: Participant;
    isLocal?: boolean;
    stream?: MediaStream;
}

export const ParticipantVideo: React.FC<ParticipantVideoProps> = ({
    participant,
    isLocal = false,
    stream
}) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const videoElement = videoRef.current;
        if (!videoElement) return;

        // Use provided stream or participant's video stream
        const videoStream = stream || participant.videoStream;

        const setupVideo = async () => {
            try {
                if (videoStream && videoStream.getTracks().length > 0) {
                    // Check if stream is active
                    const videoTracks = videoStream.getVideoTracks();
                    if (videoTracks.length > 0 && videoTracks[0].readyState === 'live') {
                        videoElement.srcObject = videoStream;

                        // Add event listeners for better error handling
                        const handleLoadedMetadata = () => {
                            videoElement.play().catch(error => {
                                // Ignore AbortError which occurs when component unmounts
                                if (error.name !== 'AbortError') {
                                    console.warn('Video play failed:', error);
                                }
                            });
                        };

                        const handleError = (error: Event) => {
                            console.warn('Video element error:', error);
                        };

                        videoElement.addEventListener('loadedmetadata', handleLoadedMetadata);
                        videoElement.addEventListener('error', handleError);

                        return () => {
                            videoElement.removeEventListener('loadedmetadata', handleLoadedMetadata);
                            videoElement.removeEventListener('error', handleError);
                        };
                    } else {
                        // Stream not ready or no video tracks
                        videoElement.srcObject = null;
                    }
                } else {
                    // No stream available
                    videoElement.srcObject = null;
                }
            } catch (error) {
                console.warn('Error setting up video:', error);
                videoElement.srcObject = null;
            }
        };

        const cleanup = setupVideo();

        // Cleanup on unmount or stream change
        return () => {
            cleanup.then(cleanupFn => {
                if (typeof cleanupFn === 'function') {
                    cleanupFn();
                }
            }).catch(() => {
                // Ignore cleanup errors
            });

            if (videoElement.srcObject) {
                videoElement.srcObject = null;
            }
        };
    }, [stream, participant.videoStream]);

    const hasVideo = stream || participant.videoStream;
    const hasAudio = participant.audioStream;

    return (
        <div className="participant-video">
            <div className="video-container">
                {hasVideo ? (
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted={isLocal} // Mute local video to prevent feedback
                        className="video-element"
                    />
                ) : (
                    <div className="video-placeholder">
                        <div className="avatar">
                            {participant.name.charAt(0).toUpperCase()}
                        </div>
                    </div>
                )}

                <div className="participant-info">
                    <span className="participant-name">
                        {isLocal ? `${participant.name} (You)` : participant.name}
                    </span>

                    <div className="media-indicators">
                        {hasVideo ? (
                            <span className="video-indicator on">📹</span>
                        ) : (
                            <span className="video-indicator off">📹</span>
                        )}

                        {hasAudio ? (
                            <span className="audio-indicator on">🎤</span>
                        ) : (
                            <span className="audio-indicator off">🎤</span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};