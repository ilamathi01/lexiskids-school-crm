package com.schoolcrm.lambda;

import com.amazonaws.serverless.exceptions.ContainerInitializationException;
import com.amazonaws.serverless.proxy.model.HttpApiV2ProxyRequest;
import com.amazonaws.serverless.proxy.model.AwsProxyResponse;
import com.amazonaws.serverless.proxy.spring.SpringBootLambdaContainerHandler;

public final class LambdaHandlers {

	private LambdaHandlers() {
	}

	/** Builds the container handler for an API Gateway HTTP API (payload format 2.0). Call from a static initializer so SnapStart captures the started context. */
	public static SpringBootLambdaContainerHandler<HttpApiV2ProxyRequest, AwsProxyResponse> httpApiV2(Class<?> application) {
		try {
			return SpringBootLambdaContainerHandler.getHttpApiV2ProxyHandler(application);
		} catch (ContainerInitializationException e) {
			throw new IllegalStateException("Could not start " + application.getSimpleName() + " in Lambda", e);
		}
	}
}
