export const getHealthStatus = () => {
    return {
        status: "healthy",
        service: "e-world-api",
        timestamp: new Date().toISOString(),
    };
};