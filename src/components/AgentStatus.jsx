import React from 'react';
import { Brain, PenTool, MessageSquare, CheckCircle, Loader2 } from 'lucide-react';

const AgentStatus = ({ update }) => {
    const getIcon = () => {
        switch (update.type) {
            case 'plan': return <Brain className="agent-icon" />;
            case 'status':
                if (update.message.includes('Executor')) {
                    return (
                        <div style={{ position: 'relative' }}>
                            <PenTool className="agent-icon" />
                            <Loader2 className="agent-icon animate-spin" style={{ position: 'absolute', top: -5, right: -5, width: 12, height: 12, backgroundColor: 'var(--bg-secondary)', borderRadius: '50%' }} />
                        </div>
                    );
                }
                if (update.message.includes('Critic')) {
                    return (
                        <div style={{ position: 'relative' }}>
                            <MessageSquare className="agent-icon" />
                            <Loader2 className="agent-icon animate-spin" style={{ position: 'absolute', top: -5, right: -5, width: 12, height: 12, backgroundColor: 'var(--bg-secondary)', borderRadius: '50%' }} />
                        </div>
                    );
                }
                return <Loader2 className="agent-icon animate-spin" />;
            case 'critique': return <MessageSquare className="agent-icon" />;
            case 'section_complete': return <CheckCircle className="agent-icon" />;
            case 'complete': return <CheckCircle className="agent-icon" />;
            default: return <Brain className="agent-icon" />;
        }
    };

    const getBorderClass = () => {
        switch (update.type) {
            case 'plan': return 'plan';
            case 'status':
                if (update.message.includes('Executor')) return 'executor';
                if (update.message.includes('Critic')) return 'critic';
                return '';
            case 'critique': return 'critic';
            case 'section_complete': return 'executor';
            case 'complete': return 'complete';
            default: return '';
        }
    };

    const renderContent = () => {
        if (update.type === 'plan') {
            return (
                <div>
                    <h4>Planner</h4>
                    <p>Plan established:</p>
                    <ul style={{ margin: '0.5rem 0 0 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {update.plan.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                </div>
            );
        }
        if (update.type === 'critique') {
            return (
                <div>
                    <h4>Critic (Score: {update.score}/10)</h4>
                    <p>Reviewing "{update.section}"...</p>
                    <p style={{ fontStyle: 'italic', marginTop: '0.5rem', color: 'var(--text-secondary)' }}>"{update.feedback}"</p>
                </div>
            );
        }
        if (update.type === 'section_complete') {
            return (
                <div>
                    <h4>Executor</h4>
                    <p>Completed: <strong>{update.section}</strong></p>
                </div>
            )
        }

        return (
            <div>
                <h4>System</h4>
                <p>{update.message}</p>
            </div>
        );
    };

    return (
        <div className={`status-item ${getBorderClass()}`}>
            {getIcon()}
            <div className="status-content">
                {renderContent()}
            </div>
        </div>
    );
};

export default AgentStatus;
