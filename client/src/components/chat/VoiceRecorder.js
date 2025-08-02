import React, { useState, useRef } from 'react';
import { FiMic, FiSquare, FiPlay, FiPause, FiX, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';

const VoiceRecorder = ({ onRecord, onClose }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  
  const mediaRecorderRef = useRef(null);
  const audioRef = useRef(null);
  const timerRef = useRef(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      
      const chunks = [];
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        chunks.push(event.data);
      };
      
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
    } catch (error) {
      console.error('Error starting recording:', error);
      toast.error('Failed to start recording. Please check microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const handlePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  const handleSend = async () => {
    if (!audioBlob) return;
    
    try {
      await onRecord(audioBlob);
      onClose();
    } catch (error) {
      console.error('Error sending voice message:', error);
      toast.error('Failed to send voice message');
    }
  };

  const handleDiscard = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Voice Message</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <FiX className="h-5 w-5" />
            </button>
          </div>

          {!audioBlob ? (
            // Recording Interface
            <div className="text-center space-y-4">
              <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <FiMic className="h-8 w-8 text-red-500" />
              </div>
              
              <div>
                <h4 className="text-lg font-medium text-gray-900">
                  {isRecording ? 'Recording...' : 'Ready to Record'}
                </h4>
                <p className="text-sm text-gray-500">
                  {isRecording ? 'Click stop when finished' : 'Click record to start'}
                </p>
              </div>

              {isRecording && (
                <div className="text-2xl font-mono text-red-500">
                  {formatTime(recordingTime)}
                </div>
              )}

              <div className="flex justify-center space-x-4">
                {!isRecording ? (
                  <button
                    onClick={startRecording}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <FiMic className="h-4 w-4" />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="btn-danger flex items-center space-x-2"
                  >
                    <FiSquare className="h-4 w-4" />
                    <span>Stop Recording</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            // Playback Interface
            <div className="text-center space-y-4">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <FiPlay className="h-8 w-8 text-green-500" />
              </div>
              
              <div>
                <h4 className="text-lg font-medium text-gray-900">Voice Message</h4>
                <p className="text-sm text-gray-500">
                  Duration: {formatTime(recordingTime)}
                </p>
              </div>

              <audio
                ref={audioRef}
                src={audioUrl}
                onEnded={handleAudioEnded}
                className="hidden"
              />

              <div className="flex justify-center space-x-4">
                <button
                  onClick={handlePlayPause}
                  className="btn-secondary flex items-center space-x-2"
                >
                  {isPlaying ? (
                    <>
                      <FiPause className="h-4 w-4" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <FiPlay className="h-4 w-4" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                
                <button
                  onClick={handleDiscard}
                  className="btn-danger flex items-center space-x-2"
                >
                  <FiTrash2 className="h-4 w-4" />
                  <span>Discard</span>
                </button>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={handleSend}
                  className="btn-primary flex-1 flex items-center justify-center space-x-2"
                >
                  <FiMic className="h-4 w-4" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoiceRecorder; 