import React from 'react';
import { format } from 'date-fns';
import { FiMessageSquare, FiImage, FiVideo, FiFile, FiMic } from 'react-icons/fi';

const ConversationList = ({ conversations, selectedConversation, onSelectConversation, currentUser }) => {
  const getOtherParticipant = (conversation) => {
    return conversation.participants.find(p => p._id !== currentUser.id);
  };

  const getLastMessagePreview = (message) => {
    if (!message) return 'No messages yet';
    
    switch (message.messageType) {
      case 'text':
        return message.content.length > 50 
          ? message.content.substring(0, 50) + '...' 
          : message.content;
      case 'image':
        return '📷 Image';
      case 'video':
        return '🎥 Video';
      case 'voice':
        return '🎤 Voice message';
      case 'file':
        return '📎 File';
      default:
        return 'Message';
    }
  };

  const getMessageIcon = (messageType) => {
    switch (messageType) {
      case 'image':
        return <FiImage className="h-4 w-4" />;
      case 'video':
        return <FiVideo className="h-4 w-4" />;
      case 'voice':
        return <FiMic className="h-4 w-4" />;
      case 'file':
        return <FiFile className="h-4 w-4" />;
      default:
        return <FiMessageSquare className="h-4 w-4" />;
    }
  };

  const formatLastMessageTime = (timestamp) => {
    if (!timestamp) return '';
    
    const messageDate = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - messageDate) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return format(messageDate, 'HH:mm');
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return format(messageDate, 'MMM dd');
    }
  };

  if (conversations.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
            <FiMessageSquare className="h-6 w-6 text-gray-400" />
          </div>
          <p className="text-gray-500 text-sm">No conversations yet</p>
          <p className="text-gray-400 text-xs mt-1">
            {currentUser.role === 'admin' 
              ? 'Create assignments to see conversations' 
              : 'Contact your administrator to get assigned'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1 p-2">
      {conversations.map((conversation) => {
        const otherParticipant = getOtherParticipant(conversation);
        const isSelected = selectedConversation?.conversationId === conversation.conversationId;
        const unreadCount = conversation.lastMessage && 
          conversation.lastMessage.senderId._id !== currentUser.id && 
          !conversation.lastMessage.isRead ? 1 : 0;

        return (
          <div
            key={conversation.conversationId}
            onClick={() => onSelectConversation(conversation)}
            className={`p-3 rounded-lg cursor-pointer transition-colors duration-200 ${
              isSelected 
                ? 'bg-primary-50 border border-primary-200' 
                : 'hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center space-x-3">
              {/* Avatar */}
              <div className="relative">
                <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium">
                    {otherParticipant.customName.charAt(0).toUpperCase()}
                  </span>
                </div>
                {otherParticipant.isOnline && (
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-gray-900 truncate">
                    {otherParticipant.customName}
                  </h4>
                  <div className="flex items-center space-x-2">
                    {conversation.lastMessage && (
                      <span className="text-xs text-gray-500">
                        {formatLastMessageTime(conversation.lastMessage.createdAt)}
                      </span>
                    )}
                    {unreadCount > 0 && (
                      <span className="w-2 h-2 bg-red-500 rounded-full" />
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 mt-1">
                  {conversation.lastMessage && (
                    <>
                      <div className="text-gray-400">
                        {getMessageIcon(conversation.lastMessage.messageType)}
                      </div>
                      <p className={`text-sm truncate ${
                        unreadCount > 0 ? 'text-gray-900 font-medium' : 'text-gray-500'
                      }`}>
                        {getLastMessagePreview(conversation.lastMessage)}
                      </p>
                    </>
                  )}
                  {!conversation.lastMessage && (
                    <p className="text-sm text-gray-400 italic">
                      No messages yet
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ConversationList; 