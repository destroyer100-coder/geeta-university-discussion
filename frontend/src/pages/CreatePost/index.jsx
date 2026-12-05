import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CreatePostModal } from '../../components/composer/CreatePostModal';

export const CreatePostPage = () => {
  const navigate = useNavigate();

  return (
    <div style={{ padding: '4px 0 24px' }}>
      <CreatePostModal
        isOpen={true}
        isInline={true}
        onClose={() => navigate(-1)}
        onPostCreated={(post) => {
          navigate(post?._id ? `/discussions/${post._id}` : '/');
        }}
      />
    </div>
  );
};
