import React, { useState } from 'react';
import { FiPlay, FiPause, FiDownload, FiImage, FiVideo, FiFile, FiMic } from 'react-icons/fi';
import { format } from 'date-fns';

const MessageBubble = ({ message, isOwn, currentUser }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio] = useState(message.messageType === 'voice' ? new Audio(message.fileUrl) : null);

  const handlePlayPause = () => {
    if (audio) {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        audio.play();
        setIsPlaying(true);
      }
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  React.useEffect(() => {
    if (audio) {
      audio.addEventListener('ended', handleAudioEnded);
      return () => {
        audio.removeEventListener('ended', handleAudioEnded);
      };
    }
  }, [audio]);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const renderMessageContent = () => {
    switch (message.messageType) {
      case 'text':
        return (
          <div className="text-sm">
            {message.content}
          </div>
        );

      case 'image':
        return (
          <div className="space-y-2">
            <img
              src={message.fileUrl}
              alt={message.fileName || 'Image'}
              className="max-w-xs rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => window.open(message.fileUrl, '_blank')}
            />
            {message.fileName && (
              <div className="text-xs text-gray-500">
                {message.fileName} ({formatFileSize(message.fileSize)})
              </div>
            )}
          </div>
        );

      case 'video':
        return (
          <div className="space-y-2">
            <video
              src={message.fileUrl}
              controls
              className="max-w-xs rounded-lg"
              preload="metadata"
            />
            {message.fileName && (
              <div className="text-xs text-gray-500">
                {message.fileName} ({formatFileSize(message.fileSize)})
              </div>
            )}
          </div>
        );

      case 'voice':
        return (
          <div className="flex items-center space-x-3 p-3 bg-gray-100 rounded-lg">
            <button
              onClick={handlePlayPause}
              className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white hover:bg-primary-700 transition-colors"
            >
              {isPlaying ? <FiPause className="h-4 w-4" /> : <FiPlay className="h-4 w-4" />}
            </button>
            <div className="flex-1">
              <div className="w-full bg-gray-300 rounded-full h-2">
                <div className="bg-primary-600 h-2 rounded-full" style={{ width: '0%' }} />
              </div>
            </div>
            <div className="text-xs text-gray-500">
              {message.duration ? formatDuration(message.duration) : '0:00'}
            </div>
            <FiMic className="h-4 w-4 text-gray-400" />
          </div>
        );

      case 'file':
        return (
          <div className="flex items-center space-x-3 p-3 bg-gray-100 rounded-lg">
            <FiFile className="h-6 w-6 text-gray-400" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">
                {message.fileName || 'File'}
              </div>
              <div className="text-xs text-gray-500">
                {formatFileSize(message.fileSize)}
              </div>
            </div>
            <a
              href={message.fileUrl}
              download={message.fileName}
              className="text-primary-600 hover:text-primary-700"
            >
              <FiDownload className="h-4 w-4" />
            </a>
          </div>
        );

      default:
        return (
          <div className="text-sm">
            {message.content}
          </div>
        );
    }
  };

  const getMessageIcon = () => {
    switch (message.messageType) {
      case 'image':
        return <FiImage className="h-4 w-4" />;
      case 'video':
        return <FiVideo className="h-4 w-4" />;
      case 'voice':
        return <FiMic className="h-4 w-4" />;
      case 'file':
        return <FiFile className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-xs lg:max-w-md ${isOwn ? 'order-2' : 'order-1'}`}>
        <div className={`flex items-end space-x-2 ${isOwn ? 'flex-row-reverse space-x-reverse' : ''}`}>
          {!isOwn && (
            <div className="w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-medium">
                {message.senderId.customName.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          
          <div className={`chat-bubble ${isOwn ? 'chat-bubble-sent' : 'chat-bubble-received'}`}>
            {!isOwn && (
              <div className="text-xs text-gray-500 mb-1">
                {message.senderId.customName}
              </div>
            )}
            
            <div className="flex items-start space-x-2">
              {getMessageIcon() && (
                <div className="text-gray-400 mt-0.5">
                  {getMessageIcon()}
                </div>
              )}
              <div className="flex-1">
                {renderMessageContent()}
              </div>
            </div>
            
            <div className={`flex items-center justify-between mt-2 text-xs ${
              isOwn ? 'text-white opacity-75' : 'text-gray-500'
            }`}>
              <span>
                {format(new Date(message.createdAt), 'HH:mm')}
              </span>
              {isOwn && (
                <div className="flex items-center space-x-1">
                  {message.isDelivered && (
                    <div className="w-3 h-3 bg-current rounded-full opacity-50" />
                  )}
                  {message.isRead && (
                    <div className="w-3 h-3 bg-current rounded-full" />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble; 