import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { FiSend, FiPaperclip, FiMic, FiLogOut, FiSearch, FiMoreVertical } from 'react-icons/fi';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import MessageBubble from '../components/chat/MessageBubble';
import ConversationList from '../components/chat/ConversationList';
import FileUpload from '../components/chat/FileUpload';
import VoiceRecorder from '../components/chat/VoiceRecorder';

const ChatInterface = () => {
  const { user, logout } = useAuth();
  const { socket, isConnected, sendMessage, startTyping, stopTyping, markAsRead } = useSocket();
  
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [typing, setTyping] = useState(false);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.conversationId);
    }
  }, [selectedConversation]);

  useEffect(() => {
    if (socket) {
      socket.on('new_message', handleNewMessage);
      socket.on('user_typing', handleUserTyping);
      socket.on('user_stopped_typing', handleUserStoppedTyping);
      socket.on('messages_read', handleMessagesRead);
      socket.on('message_sent', handleMessageSent);

      return () => {
        socket.off('new_message');
        socket.off('user_typing');
        socket.off('user_stopped_typing');
        socket.off('messages_read');
        socket.off('message_sent');
      };
    }
  }, [socket, selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/chat/conversations');
      setConversations(response.data.conversations);
      if (response.data.conversations.length > 0 && !selectedConversation) {
        setSelectedConversation(response.data.conversations[0]);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await axios.get(`/api/chat/messages/${conversationId}`);
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error('Failed to load messages');
    }
  };

  const handleNewMessage = (data) => {
    if (selectedConversation && 
        (data.message.senderId._id === selectedConversation.participants[0]._id || 
         data.message.senderId._id === selectedConversation.participants[1]._id)) {
      setMessages(prev => [...prev, data.message]);
      markAsRead(data.message.senderId._id);
    }
    fetchConversations(); // Update conversation list
  };

  const handleUserTyping = (data) => {
    if (selectedConversation && data.conversationId === selectedConversation.conversationId) {
      setTyping(true);
    }
  };

  const handleUserStoppedTyping = (data) => {
    if (selectedConversation && data.conversationId === selectedConversation.conversationId) {
      setTyping(false);
    }
  };

  const handleMessagesRead = (data) => {
    // Update message read status
    setMessages(prev => prev.map(msg => 
      msg.senderId._id === data.readerId ? { ...msg, isRead: true } : msg
    ));
  };

  const handleMessageSent = (data) => {
    setMessages(prev => [...prev, data.message]);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation) return;

    const receiverId = selectedConversation.participants.find(p => p._id !== user.id)?._id;
    if (!receiverId) return;

    const messageData = {
      receiverId,
      content: newMessage.trim(),
      messageType: 'text'
    };

    sendMessage(messageData);
    setNewMessage('');
    stopTyping(receiverId);
  };

  const handleTyping = () => {
    if (!selectedConversation) return;
    
    const receiverId = selectedConversation.participants.find(p => p._id !== user.id)?._id;
    if (!receiverId) return;

    startTyping(receiverId);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping(receiverId);
    }, 3000);
  };

  const handleFileUpload = async (file, type) => {
    try {
      const formData = new FormData();
      formData.append(type, file);

      const response = await axios.post(`/api/upload/${type}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const receiverId = selectedConversation.participants.find(p => p._id !== user.id)?._id;
      if (!receiverId) return;

      const messageData = {
        receiverId,
        messageType: type,
        fileUrl: response.data.data.url,
        fileName: response.data.data.fileName,
        fileSize: response.data.data.fileSize
      };

      sendMessage(messageData);
      setShowFileUpload(false);
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Failed to upload file');
    }
  };

  const handleVoiceRecord = async (audioBlob) => {
    try {
      const formData = new FormData();
      formData.append('voice', audioBlob, 'voice-message.webm');

      const response = await axios.post('/api/upload/voice', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const receiverId = selectedConversation.participants.find(p => p._id !== user.id)?._id;
      if (!receiverId) return;

      const messageData = {
        receiverId,
        messageType: 'voice',
        fileUrl: response.data.data.url,
        fileName: response.data.data.fileName,
        fileSize: response.data.data.fileSize,
        duration: response.data.data.duration
      };

      sendMessage(messageData);
      setShowVoiceRecorder(false);
    } catch (error) {
      console.error('Error recording voice:', error);
      toast.error('Failed to record voice message');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const getOtherParticipant = () => {
    if (!selectedConversation) return null;
    return selectedConversation.participants.find(p => p._id !== user.id);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center">
                <span className="text-white font-medium">
                  {user?.customName?.charAt(0)?.toUpperCase()}
                </span>
              </div>
              <div>
                <h2 className="font-semibold text-gray-900">{user?.customName}</h2>
                <p className="text-sm text-gray-500">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-gray-600"
              title="Logout"
            >
              <FiLogOut className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-gray-200">
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          <ConversationList
            conversations={conversations.filter(conv => 
              conv.participants.some(p => 
                p.customName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.loginId.toLowerCase().includes(searchTerm.toLowerCase())
              )
            )}
            selectedConversation={selectedConversation}
            onSelectConversation={setSelectedConversation}
            currentUser={user}
          />
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="bg-white border-b border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium">
                      {getOtherParticipant()?.customName?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {getOtherParticipant()?.customName}
                    </h3>
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${getOtherParticipant()?.isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
                      <span className="text-sm text-gray-500">
                        {getOtherParticipant()?.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button className="text-gray-400 hover:text-gray-600">
                    <FiMoreVertical className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <MessageBubble
                  key={message._id}
                  message={message}
                  isOwn={message.senderId._id === user.id}
                  currentUser={user}
                />
              ))}
              {typing && (
                <div className="flex items-center space-x-2 text-gray-500 text-sm">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                  <span>{getOtherParticipant()?.customName} is typing...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="bg-white border-t border-gray-200 p-4">
              <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setShowFileUpload(true)}
                  className="text-gray-400 hover:text-gray-600 p-2"
                  title="Attach file"
                >
                  <FiPaperclip className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowVoiceRecorder(true)}
                  className="text-gray-400 hover:text-gray-600 p-2"
                  title="Record voice message"
                >
                  <FiMic className="h-5 w-5" />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => {
                    setNewMessage(e.target.value);
                    handleTyping();
                  }}
                  placeholder="Type a message..."
                  className="flex-1 input-field"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="btn-primary p-2 disabled:opacity-50"
                >
                  <FiSend className="h-5 w-5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <FiSearch className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No conversation selected</h3>
              <p className="text-gray-500">Choose a conversation from the sidebar to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* File Upload Modal */}
      {showFileUpload && (
        <FileUpload
          onUpload={handleFileUpload}
          onClose={() => setShowFileUpload(false)}
        />
      )}

      {/* Voice Recorder Modal */}
      {showVoiceRecorder && (
        <VoiceRecorder
          onRecord={handleVoiceRecord}
          onClose={() => setShowVoiceRecorder(false)}
        />
      )}
    </div>
  );
};

export default ChatInterface; 