package com.schoolcrm;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

import com.amazonaws.services.lambda.runtime.Context;
import com.amazonaws.services.lambda.runtime.RequestStreamHandler;
import com.amazonaws.serverless.proxy.model.AwsProxyResponse;
import com.amazonaws.serverless.proxy.model.HttpApiV2ProxyRequest;
import com.amazonaws.serverless.proxy.spring.SpringBootLambdaContainerHandler;
import com.schoolcrm.lambda.LambdaHandlers;

/** AWS Lambda entry point: com.schoolcrm.StreamLambdaHandler::handleRequest */
public class StreamLambdaHandler implements RequestStreamHandler {

	private static final SpringBootLambdaContainerHandler<HttpApiV2ProxyRequest, AwsProxyResponse> HANDLER =
			LambdaHandlers.httpApiV2(AttendanceServiceApplication.class);

	@Override
	public void handleRequest(InputStream input, OutputStream output, Context context) throws IOException {
		HANDLER.proxyStream(input, output, context);
	}
}
